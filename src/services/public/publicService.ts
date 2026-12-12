import type {
  PublicApiEnvelope,
  PublicClassesQueryParams,
  PublicClassItem,
  PublicFaqAskPayload,
  PublicFaqAskResponse,
  PublicProgramItem,
  PublicProgramsQueryParams,
} from '@/types/public.types';

const rawBase = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://haoxing-core-api.vercel.app/api/v1'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;
const PUBLIC_BASE = `${API_BASE_URL}/public`;

function buildQuery(params?: object): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value).trim());
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function requestPublic<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  const response = await fetch(`${PUBLIC_BASE}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as PublicApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    const fieldErrors =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? Object.values(payload.errors).flat().join(', ')
        : '';
    const message = fieldErrors
      ? `${payload?.message || 'Permintaan publik gagal'}: ${fieldErrors}`
      : payload?.message || `Permintaan publik gagal (${response.status})`;
    throw new Error(message);
  }

  return payload.data;
}

export const publicService = {
  getPrograms(params?: PublicProgramsQueryParams): Promise<PublicProgramItem[]> {
    return requestPublic<PublicProgramItem[]>(`/programs${buildQuery(params)}`);
  },

  getClasses(params?: PublicClassesQueryParams): Promise<{
    classes: PublicClassItem[];
    pagination: { page: number; limit: number; totalItems: number; totalPages: number };
  }> {
    return requestPublic<{
      classes: PublicClassItem[];
      pagination: { page: number; limit: number; totalItems: number; totalPages: number };
    }>(`/classes${buildQuery(params)}`);
  },

  askFaq(payload: PublicFaqAskPayload): Promise<PublicFaqAskResponse> {
    return requestPublic<PublicFaqAskResponse>('/faq', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};