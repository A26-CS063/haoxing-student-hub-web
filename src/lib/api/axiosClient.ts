import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

import { ApiClientError, type ApiConflictDetail } from '@/lib/api/apiError';
import { clearSession, readSession, writeSession } from '@/services/auth/sessionStore';

const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
if (!baseUrl) {
  throw new Error('VITE_API_BASE_URL belum dikonfigurasi di .env');
}

export const API_V1_BASE = `${baseUrl}/api/v1`;

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Record<string, string[]> | string[];
  conflicts?: ApiConflictDetail[];
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  skipAuth?: boolean;
}

const DEFAULT_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export const axiosClient: AxiosInstance = axios.create({
  baseURL: API_V1_BASE,
  timeout: 20_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(): Promise<string | null> {
  const current = readSession();
  if (!current?.refreshToken) return null;

  try {
    const res = await axios.post<
      ApiEnvelope<{
        accessToken?: string;
        refreshToken?: string;
        expiresIn?: number;
      }>
    >(
      `${API_V1_BASE}/auth/refresh`,
      {
        refreshToken: current.refreshToken,
      },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      },
    );

    const payload = res.data?.data;
    if (!payload?.accessToken) return null;

    const ttlMs =
      typeof payload.expiresIn === 'number' && payload.expiresIn > 0 ? payload.expiresIn * 1000 : DEFAULT_TOKEN_TTL_MS;

    writeSession({
      ...current,
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken ?? current.refreshToken,
      expiresAt: Date.now() + ttlMs,
    });

    return payload.accessToken;
  } catch {
    return null;
  }
}

axiosClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const cfg = config as RetryableRequestConfig;
  if (cfg.skipAuth) return cfg;

  const url = cfg.url ?? '';
  const isAuthEndpoint = url.startsWith('/auth/login') || url.startsWith('/auth/refresh');
  const isPublicEndpoint = url.startsWith('/public/');

  if (!isAuthEndpoint && !isPublicEndpoint && !cfg.headers.Authorization) {
    const session = readSession();
    if (session?.accessToken) {
      cfg.headers.Authorization = `Bearer ${session.accessToken}`;
    }
  }

  return cfg;
});

function toApiClientError(err: unknown): ApiClientError {
  if (err instanceof ApiClientError) return err;

  if (err instanceof AxiosError) {
    if (err.code === 'ECONNABORTED') {
      return new ApiClientError('Permintaan melebihi batas waktu. Silakan coba lagi.', {
        status: 504,
      });
    }

    const status = err.response?.status;
    const body = err.response?.data as Partial<ApiEnvelope<unknown>> | undefined;
    const baseMessage = body?.message || err.message || 'Terjadi kesalahan pada server.';

    let detailMessage = baseMessage;
    if (Array.isArray(body?.errors) && body.errors.length > 0) {
      detailMessage = `${baseMessage}: ${body.errors.join(', ')}`;
    } else if (body?.errors && typeof body.errors === 'object') {
      const flat = Object.values(body.errors).flat().filter(Boolean);
      if (flat.length > 0) {
        detailMessage = `${baseMessage}: ${flat.join(', ')}`;
      }
    }

    const nestedConflicts =
      body?.data && typeof body.data === 'object' && 'conflicts' in body.data
        ? (
            body.data as {
              conflicts?: ApiConflictDetail[];
            }
          ).conflicts
        : undefined;

    return new ApiClientError(detailMessage, {
      status,
      errors: body?.errors,
      conflicts: body?.conflicts ?? nestedConflicts,
    });
  }

  if (err instanceof Error) {
    return new ApiClientError(err.message);
  }

  return new ApiClientError('Terjadi kesalahan yang tidak diketahui.');
}

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';

    const shouldAttemptRefresh =
      status === 401 &&
      original &&
      !original._retry &&
      !original.skipAuth &&
      !url.startsWith('/auth/login') &&
      !url.startsWith('/auth/refresh');

    if (shouldAttemptRefresh) {
      original._retry = true;
      refreshPromise =
        refreshPromise ??
        performTokenRefresh().finally(() => {
          refreshPromise = null;
        });

      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return axiosClient(original);
      }

      clearSession();
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.replace('/login');
      }
    }

    return Promise.reject(toApiClientError(error));
  },
);

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await axiosClient.get<ApiEnvelope<T>>(url, config);
  return res.data.data;
}

export async function apiPost<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await axiosClient.post<ApiEnvelope<T>>(url, data, config);
  return res.data.data;
}

export async function apiPatch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await axiosClient.patch<ApiEnvelope<T>>(url, data, config);
  return res.data.data;
}

export async function apiPut<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await axiosClient.put<ApiEnvelope<T>>(url, data, config);
  return res.data.data;
}

export async function apiDelete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await axiosClient.delete<ApiEnvelope<T>>(url, config);
  return res.data.data;
}
