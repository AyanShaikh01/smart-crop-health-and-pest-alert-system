import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const TOKEN_KEY = 'schpas.access_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60_000,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

export function getAccessToken(): string | null {
  try { return window.sessionStorage.getItem(TOKEN_KEY); }
  catch { return null; }
}

export function setAccessToken(token: string | null): void {
  try { if (token) window.sessionStorage.setItem(TOKEN_KEY, token); else window.sessionStorage.removeItem(TOKEN_KEY); }
  catch { /* Cookie-based auth can still be used if browser storage is unavailable. */ }
}

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = /^\S+\s/.test(token) ? token : `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && !error.config?.authAttempt && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('schpas:unauthorized'));
    }
    return Promise.reject(error);
  },
);

declare module 'axios' {
  interface AxiosRequestConfig { authAttempt?: boolean; }
}

export function friendlyError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const responseData: unknown = error.response?.data;

    // Handle daily scan quota and other rate-limit responses.
    if (status === 429) {
      if (
        typeof responseData === 'object' &&
        responseData !== null &&
        'detail' in responseData
      ) {
        const detail = (
          responseData as { detail?: unknown }
        ).detail;

        if (typeof detail === 'string' && detail.trim()) {
          return detail;
        }
      }

      return 'Too many scan requests. Please try again later.';
    }

    if (status === 401) {
      return 'Your session has expired. Please log in again.';
    }

    if (status === 403) {
      return 'You do not have permission to do that.';
    }

    if (status === 404) {
      return 'The requested crop or image could not be found.';
    }

    if (status === 422) {
      return 'Please check the information you entered.';
    }

    if (status && status >= 500) {
      return 'Something went wrong while processing your request.';
    }

    if (!error.response) {
      return 'Unable to connect to SCHPAS. Check the API URL and your internet connection.';
    }

    return fallback;
  }

  return fallback;
}

export function isAxiosError(error: unknown): error is AxiosError { return axios.isAxiosError(error); }
export type ApiRequestConfig = AxiosRequestConfig;
