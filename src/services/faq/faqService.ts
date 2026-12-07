import type {
  AskFaqPayload,
  FaqApiEnvelope,
  FaqAskResult,
  FaqHistoryListResponse,
  FaqHistoryQueryParams,
  FaqHistoryRecord,
} from '@/types/faq.types';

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

async function requestFaq<T>(path: string, init: RequestInit = {}): Promise<T> {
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
    | FaqApiEnvelope<T>
    | null;

  if (!response.ok || !payload?.success) {
    const fieldErrors =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? Object.values(payload.errors).flat().join(', ')
        : '';
    const detail = fieldErrors
      ? `${payload?.message || 'Permintaan FAQ gagal'}: ${fieldErrors}`
      : payload?.message || `Request gagal dengan status ${response.status}`;
    throw new Error(detail);
  }

  return payload.data;
}

function buildHistoryQueryString(params?: FaqHistoryQueryParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();

  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.status) searchParams.set('status', params.status);
  if (params.mode?.trim()) searchParams.set('mode', params.mode.trim());
  if (params.startDate?.trim()) searchParams.set('startDate', params.startDate.trim());
  if (params.endDate?.trim()) searchParams.set('endDate', params.endDate.trim());
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const faqService = {
  ask(payload: AskFaqPayload): Promise<FaqAskResult> {
    return requestFaq<FaqAskResult>('/api/v1/faq', {
      method: 'POST',
      body: JSON.stringify({ pertanyaan: payload.pertanyaan.trim() }),
    });
  },

  getHistories(params?: FaqHistoryQueryParams): Promise<FaqHistoryListResponse> {
    return requestFaq<FaqHistoryListResponse>(
      `/api/v1/faq/history${buildHistoryQueryString(params)}`
    );
  },

  getHistoryById(id: string): Promise<FaqHistoryRecord> {
    return requestFaq<FaqHistoryRecord>(
      `/api/v1/faq/history/${encodeURIComponent(id)}`
    );
  },

  deleteHistory(id: string): Promise<FaqHistoryRecord> {
    return requestFaq<FaqHistoryRecord>(
      `/api/v1/faq/history/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },
};