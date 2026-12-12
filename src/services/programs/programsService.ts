import { SESSION_KEY } from '@/services/auth/sessionStore';
import type {
  CreatePeriodPayload,
  CreateProgramPayload,
  CreateTeacherPayload,
  PeriodResponse,
  ProgramApiEnvelope,
  ProgramQueryParams,
  ProgramResponse,
  TeacherResponse,
  UpdatePeriodPayload,
  UpdateProgramPayload,
  UpdateTeacherPayload,
} from '@/types/program.types';

const rawBase = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://haoxing-core-api.vercel.app/api/v1'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;
const PROGRAMS_BASE = `${API_BASE_URL}/programs`;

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

  const response = await fetch(`${PROGRAMS_BASE}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as ProgramApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    const fieldErrors =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? Object.values(payload.errors).flat().join(', ')
        : '';
    const msg = fieldErrors
      ? `${payload?.message || 'Permintaan gagal'}: ${fieldErrors}`
      : payload?.message || `Permintaan gagal (${response.status})`;
    throw new Error(msg);
  }

  return payload.data;
}

function buildProgramQueryString(params?: ProgramQueryParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.programType?.trim()) searchParams.set('programType', params.programType.trim());
  if (params.isActive) searchParams.set('isActive', params.isActive);
  if (params.requiresPretest) searchParams.set('requiresPretest', params.requiresPretest);
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const programsService = {
  // Programs
  getAll(params?: ProgramQueryParams): Promise<ProgramResponse[]> {
    return requestEnvelope<ProgramResponse[]>(buildProgramQueryString(params));
  },

  getById(id: string): Promise<ProgramResponse> {
    return requestEnvelope<ProgramResponse>(`/${encodeURIComponent(id)}`);
  },

  create(payload: CreateProgramPayload): Promise<ProgramResponse> {
    return requestEnvelope<ProgramResponse>('', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateProgramPayload): Promise<ProgramResponse> {
    return requestEnvelope<ProgramResponse>(`/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<ProgramResponse> {
    return requestEnvelope<ProgramResponse>(`/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Teachers
  getTeachers(): Promise<TeacherResponse[]> {
    return requestEnvelope<TeacherResponse[]>('/teachers');
  },

  getTeacherById(id: string): Promise<TeacherResponse> {
    return requestEnvelope<TeacherResponse>(`/teachers/${encodeURIComponent(id)}`);
  },

  createTeacher(payload: CreateTeacherPayload): Promise<TeacherResponse> {
    return requestEnvelope<TeacherResponse>('/teachers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateTeacher(id: string, payload: UpdateTeacherPayload): Promise<TeacherResponse> {
    return requestEnvelope<TeacherResponse>(`/teachers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteTeacher(id: string): Promise<TeacherResponse> {
    return requestEnvelope<TeacherResponse>(`/teachers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Periods
  getPeriods(): Promise<PeriodResponse[]> {
    return requestEnvelope<PeriodResponse[]>('/periods');
  },

  getPeriodById(id: string): Promise<PeriodResponse> {
    return requestEnvelope<PeriodResponse>(`/periods/${encodeURIComponent(id)}`);
  },

  createPeriod(payload: CreatePeriodPayload): Promise<PeriodResponse> {
    return requestEnvelope<PeriodResponse>('/periods', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updatePeriod(id: string, payload: UpdatePeriodPayload): Promise<PeriodResponse> {
    return requestEnvelope<PeriodResponse>(`/periods/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deletePeriod(id: string): Promise<PeriodResponse> {
    return requestEnvelope<PeriodResponse>(`/periods/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};