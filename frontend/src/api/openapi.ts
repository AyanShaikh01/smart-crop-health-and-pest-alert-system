import { apiClient } from './client';
import type { AuthContract, AuthField, AuthFieldKind, AuthFieldSource, DiscoveredOperation, OpenApiDocument, OpenApiOperation, OpenApiParameter, OpenApiSchema } from '../types/openapi';

let documentPromise: Promise<OpenApiDocument> | null = null;

function asObject(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export function getOpenApiDocument(): Promise<OpenApiDocument> {
  if (!documentPromise) {
    documentPromise = apiClient.get<OpenApiDocument>((import.meta.env.VITE_OPENAPI_PATH || '/openapi.json').trim(), { authAttempt: true, timeout: 12_000 })
      .then((response) => response.data)
      .catch((error: unknown) => {
        documentPromise = null;
        throw error;
      });
  }
  return documentPromise;
}

function resolveSchema(schema: OpenApiSchema | undefined, document: OpenApiDocument, depth = 0): OpenApiSchema | undefined {
  if (!schema || depth > 5) return schema;
  if (schema.$ref?.startsWith('#/components/schemas/')) {
    const key = schema.$ref.slice('#/components/schemas/'.length).replaceAll('~1', '/').replaceAll('~0', '~');
    const resolved = document.components?.schemas?.[key];
    return resolved ? resolveSchema(resolved, document, depth + 1) : schema;
  }
  if (schema.allOf?.length) {
    const properties = { ...(schema.properties ?? {}) };
    const required = new Set(schema.required ?? []);
    for (const part of schema.allOf) {
      const resolvedPart = resolveSchema(part, document, depth + 1);
      Object.assign(properties, resolvedPart?.properties ?? {});
      for (const field of resolvedPart?.required ?? []) required.add(field);
    }
    return { ...schema, properties, required: [...required] };
  }
  return schema;
}

function selectRequestContent(operation: OpenApiOperation, document: OpenApiDocument): { contentType?: string; schema?: OpenApiSchema } {
  const content = operation.requestBody?.content;
  if (!content) return {};
  const contentType = ['application/json', 'application/x-www-form-urlencoded', 'multipart/form-data']
    .find((candidate) => content[candidate]) ?? Object.keys(content)[0];
  const schema = contentType ? content[contentType]?.schema : undefined;
  return { contentType, schema: resolveSchema(schema, document) };
}

function labelFor(name: string, schema?: OpenApiSchema): string {
  if (schema?.title) return schema.title;
  return name.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function fieldKind(name: string, schema?: OpenApiSchema): AuthFieldKind {
  if (schema?.type === 'boolean') return 'checkbox';
  if (schema?.type === 'integer' || schema?.type === 'number') return 'number';
  if (schema?.format === 'email' || /email/i.test(name)) return 'email';
  if (/password|secret/i.test(name)) return 'password';
  return 'text';
}

function eligibleField(name: string, required: boolean, mode: 'login' | 'register'): boolean {
  if (required) return true;
  return mode === 'login'
    ? /^(username|email|password|phone)$/i.test(name)
    : /^(name|full_name|first_name|last_name|email|password|phone)$/i.test(name);
}

function fieldsFor(schema: OpenApiSchema | undefined, mode: 'login' | 'register', parameters: OpenApiParameter[] = []): AuthField[] {
  const properties = schema?.properties ?? {};
  const required = new Set(schema?.required ?? []);
  const fields: AuthField[] = Object.entries(properties)
    .filter(([name]) => eligibleField(name, required.has(name), mode))
    .map(([name, property]) => ({
      name,
      label: labelFor(name, property),
      kind: fieldKind(name, property),
      source: 'body',
      required: required.has(name),
      defaultValue: property.default == null ? '' : String(property.default),
      description: property.description,
    }));
  const usedNames = new Set(fields.map((field) => field.name));
  for (const parameter of parameters) {
    const name = parameter.name;
    const source = parameter.in;
    if (!name || !source || !['path', 'query', 'header'].includes(source) || usedNames.has(name)) continue;
    if (!eligibleField(name, parameter.required ?? false, mode)) continue;
    const resolved = parameter.schema;
    fields.push({ name, label: labelFor(name, resolved), kind: fieldKind(name, resolved), source: source as AuthFieldSource, required: parameter.required ?? false, defaultValue: resolved?.default == null ? '' : String(resolved.default), description: parameter.description ?? resolved?.description });
    usedNames.add(name);
  }
  return fields;
}

function normalizeParameters(value: unknown): OpenApiParameter[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = asObject(item);
    if (!row || typeof row.name !== 'string') return [];
    return [{
      name: row.name,
      in: typeof row.in === 'string' ? row.in : undefined,
      required: row.required === true,
      description: typeof row.description === 'string' ? row.description : undefined,
      schema: asObject(row.schema) as OpenApiSchema | null ?? undefined,
    }];
  });
}

function operations(document: OpenApiDocument): Array<{ path: string; method: 'get' | 'post'; operation: OpenApiOperation }> {
  const result: Array<{ path: string; method: 'get' | 'post'; operation: OpenApiOperation }> = [];
  for (const [path, rawPathItem] of Object.entries(document.paths ?? {})) {
    const pathItem = asObject(rawPathItem);
    if (!pathItem) continue;
    const inheritedParameters = normalizeParameters(pathItem.parameters);
    for (const method of ['get', 'post'] as const) {
      const candidate = asObject(pathItem[method]) as OpenApiOperation | null;
      if (!candidate) continue;
      const parameters = [...inheritedParameters, ...normalizeParameters(candidate.parameters)];
      result.push({ path, method, operation: { ...candidate, parameters } });
    }
  }
  return result;
}

function operationText(path: string, operation: OpenApiOperation): string {
  return `${path} ${operation.operationId ?? ''} ${operation.summary ?? ''}`.toLowerCase();
}

function findAuthOperation(document: OpenApiDocument, mode: 'login' | 'register'): DiscoveredOperation | null {
  const candidates = operations(document).filter(({ method }) => method === 'post').map((entry) => {
    const text = operationText(entry.path, entry.operation);
    const matches = mode === 'login'
      ? /(^|[^a-z])(login|sign[_ -]?in|authenticate|token)([^a-z]|$)/.test(text) && !/logout|refresh/.test(text)
      : /(^|[^a-z])(register|sign[_ -]?up|create[_ -]?user)([^a-z]|$)/.test(text);
    const score = (entry.path.toLowerCase().includes(`/${mode}`) ? 8 : 0)
      + ((entry.operation.operationId ?? '').toLowerCase().includes(mode) ? 5 : 0)
      + ((entry.operation.summary ?? '').toLowerCase().includes(mode) ? 3 : 0)
      + (/auth|user/.test(text) ? 1 : 0);
    return { ...entry, matches, score };
  }).filter((candidate) => candidate.matches).sort((a, b) => b.score - a.score);
  const chosen = candidates[0];
  if (!chosen) return null;
  const { contentType, schema } = selectRequestContent(chosen.operation, document);
  return { path: chosen.path, method: chosen.method, contentType, schema, fields: fieldsFor(schema, mode, chosen.operation.parameters), operation: chosen.operation };
}

function findCurrentUserOperation(document: OpenApiDocument): DiscoveredOperation | null {
  const candidate = operations(document).filter(({ method }) => method === 'get').map((entry) => {
    const text = operationText(entry.path, entry.operation);
    const score = (/\/users?\/me(?:$|\{)/.test(entry.path.toLowerCase()) ? 10 : 0)
      + (/current[_ -]?user|user[_ -]?me|profile/.test(text) ? 6 : 0);
    return { ...entry, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)[0];
  return candidate ? { path: candidate.path, method: 'get', fields: [], operation: candidate.operation } : null;
}

export async function discoverAuthContract(): Promise<AuthContract> {
  const document = await getOpenApiDocument();
  return {
    login: findAuthOperation(document, 'login'),
    register: findAuthOperation(document, 'register'),
    currentUser: findCurrentUserOperation(document),
  };
}

export interface UploadContract {
  path: string;
  contentType: string;
  fieldName: string;
}

export async function discoverCropUploadContract(): Promise<UploadContract> {
  const document = await getOpenApiDocument();
  const path = Object.keys(document.paths ?? {}).find((candidate) => candidate.toLowerCase().includes('/images/crops/') && candidate.includes('{'));
  const operation = path ? asObject(document.paths?.[path])?.post as OpenApiOperation | undefined : undefined;
  if (!path || !operation) throw new Error('OpenAPI does not document the crop-image upload route.');
  const { contentType, schema } = selectRequestContent(operation, document);
  const properties = schema?.properties ?? {};
  const fieldName = Object.keys(properties).find((key) => key !== 'crop_id' && key !== 'cropId');
  if (!contentType?.includes('multipart/form-data') || !fieldName) {
    throw new Error('OpenAPI does not document a multipart file field for crop-image upload.');
  }
  return { path, contentType, fieldName };
}

export function formValues(fields: AuthField[], values: Record<string, string | boolean>): Record<string, string | boolean> {
  return Object.fromEntries(fields.map((field) => [field.name, values[field.name] ?? field.defaultValue ?? '']));
}
