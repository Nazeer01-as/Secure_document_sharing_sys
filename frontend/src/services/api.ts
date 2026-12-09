import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let cachedCsrfToken: string | null = null;
let csrfPromise: Promise<string> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function setCsrfToken(token: string | null | undefined) {
  if (token) {
    cachedCsrfToken = token;
  }
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (cachedCsrfToken && !forceRefresh) {
    return cachedCsrfToken;
  }
  if (!csrfPromise || forceRefresh) {
    csrfPromise = api
      .get<{ csrfToken: string }>('/api/auth/csrf-token')
      .then((res) => {
        cachedCsrfToken = res.data.csrfToken;
        return cachedCsrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const method = (config.method || 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    config.headers.set('X-CSRF-Token', token);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error?: string }>) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _csrfRetried?: boolean })
      | undefined;

    if (
      error.response?.status === 403 &&
      error.response.data?.error?.includes('CSRF') &&
      originalRequest &&
      !originalRequest._csrfRetried
    ) {
      originalRequest._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      originalRequest.headers.set('X-CSRF-Token', freshToken);
      return api.request(originalRequest);
    }

    const requestUrl = originalRequest?.url || '';
    if (
      error.response?.status === 401 &&
      !requestUrl.includes('/api/auth/login') &&
      !requestUrl.includes('/api/auth/register') &&
      !requestUrl.includes('/api/auth/me')
    ) {
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Request failed'): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 413) return 'File exceeds maximum allowed size of 10 MB.';
    if (status === 429) return 'Too many requests. Please wait a moment and try again.';
    const data = err.response?.data as
      | { error?: string; details?: Record<string, string[]> }
      | undefined;
    if (data?.details) {
      const firstField = Object.values(data.details).find((arr) => arr && arr.length > 0);
      if (firstField?.[0]) return firstField[0];
    }
    if (data?.error) return data.error;
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
