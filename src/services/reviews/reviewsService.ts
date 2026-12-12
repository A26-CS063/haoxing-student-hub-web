import { SESSION_KEY } from '@/services/auth/sessionStore';
import type {
  CreateReviewPayload,
  ReviewApiEnvelope,
  ReviewListResponse,
  ReviewQueryParams,
  ReviewResponse,
  UpdateReviewPayload,
} from '@/types/review.types';

const rawBase = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://haoxing-core-api.vercel.app/api/v1'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;
const REVIEWS_BASE = `${API_BASE_URL}/reviews`;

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

function buildQueryString(params?: ReviewQueryParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.studentId?.trim()) searchParams.set('studentId', params.studentId.trim());
  if (params.rating !== undefined) searchParams.set('rating', String(params.rating));
  if (params.sentimentLabel) searchParams.set('sentimentLabel', params.sentimentLabel);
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

  const response = await fetch(`${REVIEWS_BASE}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as ReviewApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    const fieldErrors =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? Object.values(payload.errors).flat().join(', ')
        : '';
    const msg = fieldErrors
      ? `${payload?.message || 'Permintaan gagal'}: ${fieldErrors}`
      : payload?.message || `Permintaan ulasan gagal (${response.status})`;
    throw new Error(msg);
  }

  return payload.data;
}

export const reviewsService = {
  getAll(params?: ReviewQueryParams): Promise<ReviewListResponse> {
    return requestEnvelope<ReviewListResponse>(buildQueryString(params));
  },

  getById(id: string): Promise<ReviewResponse> {
    return requestEnvelope<ReviewResponse>(`/${encodeURIComponent(id)}`);
  },

  create(payload: CreateReviewPayload): Promise<ReviewResponse> {
    return requestEnvelope<ReviewResponse>('', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateReviewPayload): Promise<ReviewResponse> {
    return requestEnvelope<ReviewResponse>(`/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<ReviewResponse> {
    return requestEnvelope<ReviewResponse>(`/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};