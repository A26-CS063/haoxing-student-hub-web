import { SESSION_KEY } from '@/services/auth/sessionStore';
import type {
  ClassApiEnvelope,
  ClassListResponse,
  ClassQueryParams,
  ClassScheduleConflictDetail,
  ClassScheduleDetail,
  ClassScheduleSummary,
  CreateClassPayload,
  UpdateClassPayload,
} from '@/types/class.types';

const rawBase = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://haoxing-core-api.vercel.app/api/v1'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;
const CLASSES_BASE = `${API_BASE_URL}/classes`;

export class ClassRequestError extends Error {
  status?: number;
  conflicts?: ClassScheduleConflictDetail[];

  constructor(
    message: string,
    status?: number,
    conflicts?: ClassScheduleConflictDetail[]
  ) {
    super(message);
    this.name = 'ClassRequestError';
    this.status = status;
    this.conflicts = conflicts;
  }
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string; expiresAt?: number };
    if (typeof parsed.expiresAt === 'number' && Date.now() >= parsed.expiresAt) {
      return null;
    }
    const token = String(parsed.accessToken ?? '').trim();
    return token ? token.replace(/^Bearer\s+/i, '').trim() : null;
  } catch {
    return null;
  }
}

function buildQueryString(params?: ClassQueryParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  if (params.periodId?.trim()) searchParams.set('periodId', params.periodId.trim());
  if (params.programId?.trim()) searchParams.set('programId', params.programId.trim());
  if (params.teacherId?.trim()) searchParams.set('teacherId', params.teacherId.trim());
  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

async function requestEnvelope<T>(path = '', init: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);

  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${CLASSES_BASE}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as
    | (ClassApiEnvelope<T> & { data?: { conflicts?: ClassScheduleConflictDetail[] } })
    | null;

  if (!response.ok || !payload?.success) {
    const fieldErrors =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? Object.values(payload.errors).flat().join(', ')
        : '';
    const message = fieldErrors
      ? `${payload?.message || 'Permintaan gagal'}: ${fieldErrors}`
      : payload?.message || `Permintaan jadwal kelas gagal (${response.status})`;

    const conflicts =
      payload?.conflicts ??
      (payload?.data &&
      typeof payload.data === 'object' &&
      'conflicts' in payload.data &&
      Array.isArray(payload.data.conflicts)
        ? payload.data.conflicts
        : undefined);

    throw new ClassRequestError(message, response.status, conflicts);
  }

  return payload.data as T;
}

export const classesService = {
  getAll(params?: ClassQueryParams): Promise<ClassListResponse> {
    return requestEnvelope<ClassListResponse>(buildQueryString(params));
  },

  getById(id: string): Promise<ClassScheduleDetail> {
    return requestEnvelope<ClassScheduleDetail>(`/${encodeURIComponent(id)}`);
  },

  create(payload: CreateClassPayload): Promise<ClassScheduleSummary> {
    return requestEnvelope<ClassScheduleSummary>('', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateClassPayload): Promise<ClassScheduleSummary> {
    return requestEnvelope<ClassScheduleSummary>(`/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<void> {
    return requestEnvelope<void>(`/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};