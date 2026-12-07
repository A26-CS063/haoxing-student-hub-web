import type {
  CheckConflictParams,
  CreateEnrollmentPayload,
  EnrollmentApiEnvelope,
  EnrollmentCheckResult,
  EnrollmentListResponse,
  EnrollmentQueryParams,
  EnrollmentResult,
} from '@/types/enrollment.types';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'https://haoxing-core-api.vercel.app'
)
  .trim()
  .replace(/\/+$/, '');

function getAccessToken(): string | null {
  try {
    const raw = localStorage.getItem('hsh.session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken ?? null;
  } catch {
    return null;
  }
}

async function requestEnvelope<T>(path: string, init: RequestInit = {}): Promise<T> {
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

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as
    | EnrollmentApiEnvelope<T>
    | null;

  if (!response.ok || !payload?.success) {
    const fieldErrors =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? Object.values(payload.errors).flat().join(', ')
        : '';
    const detail = fieldErrors
      ? `${payload?.message || 'Permintaan gagal'}: ${fieldErrors}`
      : payload?.message || `Request gagal dengan status ${response.status}`;

    const err = new Error(detail) as Error & {
      status?: number;
      conflicts?: EnrollmentCheckResult['conflicts'];
    };
    err.status = response.status;
    if (
      payload?.data &&
      typeof payload.data === 'object' &&
      'conflicts' in payload.data &&
      Array.isArray((payload.data as { conflicts?: unknown }).conflicts)
    ) {
      err.conflicts = (payload.data as { conflicts: EnrollmentCheckResult['conflicts'] })
        .conflicts;
    }
    throw err;
  }

  return payload.data;
}

function buildQueryString(params?: EnrollmentQueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();

  if (params.studentId?.trim()) search.set('studentId', params.studentId.trim());
  if (params.classId?.trim()) search.set('classId', params.classId.trim());
  if (params.periodId?.trim()) search.set('periodId', params.periodId.trim());
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));

  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const enrollmentsService = {
  getAll(params?: EnrollmentQueryParams): Promise<EnrollmentListResponse> {
    return requestEnvelope<EnrollmentListResponse>(
      `/api/v1/enrollments${buildQueryString(params)}`
    );
  },

  checkConflict(params: CheckConflictParams): Promise<EnrollmentCheckResult> {
    const search = new URLSearchParams({
      studentId: params.studentId.trim(),
      classId: params.classId.trim(),
    });
    return requestEnvelope<EnrollmentCheckResult>(
      `/api/v1/enrollments/check-conflict?${search.toString()}`
    );
  },

  create(payload: CreateEnrollmentPayload): Promise<EnrollmentResult> {
    return requestEnvelope<EnrollmentResult>('/api/v1/enrollments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<void> {
    return requestEnvelope<void>(`/api/v1/enrollments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};