import type { AxiosResponse } from 'axios';
import type { AuthenticatedUser } from '../types/models';
import type { AuthContract, DiscoveredOperation } from '../types/openapi';
import { apiClient, setAccessToken } from './client';
import { discoverAuthContract } from './openapi';

let contractPromise: Promise<AuthContract> | null = null;
export function getAuthContract(): Promise<AuthContract> {
  if (!contractPromise) {
    contractPromise = discoverAuthContract().catch((error: unknown) => {
      contractPromise = null;
      throw error;
    });
  }
  return contractPromise;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function unwrap(value: unknown): unknown {
  const record = asRecord(value);
  return record && 'data' in record ? record.data : value;
}

function extractUser(value: unknown): AuthenticatedUser | null {
  const record = asRecord(unwrap(value));
  if (!record) return null;
  const nested = asRecord(record.user) ?? asRecord(record.account);
  const candidate = nested ?? record;
  const email = typeof candidate.email === 'string' ? candidate.email : undefined;
  const name = typeof candidate.name === 'string' ? candidate.name
    : typeof candidate.full_name === 'string' ? candidate.full_name
      : typeof candidate.username === 'string' ? candidate.username : undefined;
  return { ...candidate, id: typeof candidate.id === 'string' ? candidate.id : undefined, name, email };
}

function extractToken(value: unknown): string | null {
  const record = asRecord(unwrap(value));
  if (!record) return null;
  const token = record.access_token ?? record.accessToken ?? record.token;
  return typeof token === 'string' && token.length > 0 ? token : null;
}

function extractTokenType(value: unknown): string {
  const record = asRecord(unwrap(value));
  const valueType = record?.token_type ?? record?.tokenType;
  return typeof valueType === 'string' ? valueType : 'Bearer';
}

function bodyFields(operation: DiscoveredOperation) {
  return operation.fields.filter((field) => field.source === 'body' || !field.source);
}

function buildBody(operation: DiscoveredOperation, values: Record<string, string | boolean>): FormData | URLSearchParams | Record<string, string | boolean> {
  const data = Object.fromEntries(bodyFields(operation).map((field) => [field.name, values[field.name] ?? field.defaultValue ?? '']));
  if (operation.contentType?.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(data)) params.set(key, String(value));
    return params;
  }
  if (operation.contentType?.includes('multipart/form-data')) {
    const form = new FormData();
    for (const [key, value] of Object.entries(data)) form.set(key, String(value));
    return form;
  }
  return data;
}

async function sendAuth(operation: DiscoveredOperation, values: Record<string, string | boolean>): Promise<AxiosResponse<unknown>> {
  let url = operation.path.replace(/\{([^}]+)\}/g, (_match, name: string) => {
    const field = operation.fields.find((candidate) => candidate.name === name && candidate.source === 'path');
    if (!field) throw new Error(`The OpenAPI path parameter “${name}” is not described.`);
    return encodeURIComponent(String(values[name] ?? field.defaultValue ?? ''));
  });
  const query = Object.fromEntries(operation.fields.filter((field) => field.source === 'query').map((field) => [field.name, String(values[field.name] ?? field.defaultValue ?? '')]));
  const parameterHeaders = Object.fromEntries(operation.fields.filter((field) => field.source === 'header').map((field) => [field.name, String(values[field.name] ?? field.defaultValue ?? '')]));
  const body = bodyFields(operation);
  const headers = {
    ...(body.length && operation.contentType && !operation.contentType.includes('multipart/form-data') ? { 'Content-Type': operation.contentType } : {}),
    ...parameterHeaders,
  };
  const response = await apiClient.request({
    method: operation.method,
    url,
    data: body.length ? buildBody(operation, values) : undefined,
    params: Object.keys(query).length ? query : undefined,
    authAttempt: true,
    headers,
  });
  return response;
}

export interface AuthResult {
  user: AuthenticatedUser | null;
  response: unknown;
}

export async function login(values: Record<string, string | boolean>): Promise<AuthResult> {
  const contract = await getAuthContract();
  if (!contract.login) throw new Error('The backend OpenAPI document does not expose a login operation.');
  const response = await sendAuth(contract.login, values);
  const token = extractToken(response.data);
  if (token) setAccessToken(`${extractTokenType(response.data)} ${token}`.replace(/^Bearer Bearer /i, 'Bearer '));
  return { user: extractUser(response.data), response: response.data };
}

export async function register(values: Record<string, string | boolean>): Promise<AuthResult> {
  const contract = await getAuthContract();
  if (!contract.register) throw new Error('The backend OpenAPI document does not expose a registration operation.');
  const response = await sendAuth(contract.register, values);
  const token = extractToken(response.data);
  if (token) setAccessToken(`${extractTokenType(response.data)} ${token}`.replace(/^Bearer Bearer /i, 'Bearer '));
  return { user: extractUser(response.data), response: response.data };
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const contract = await getAuthContract();
  if (!contract.currentUser) return null;
  const response = await apiClient.get<unknown>(contract.currentUser.path, { timeout: 5_000 });
  return extractUser(response.data);
}

export function userFromStoredToken(): AuthenticatedUser | null {
  try {
    const stored = sessionStorage.getItem('schpas.access_token');
    if (!stored) return null;
    const token = stored.replace(/^\S+\s+/, '');
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const parsed = JSON.parse(window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))) as Record<string, unknown>;
    return extractUser(parsed);
  } catch { return null; }
}
