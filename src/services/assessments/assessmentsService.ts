import {
  AiPredictionResult,
  ApiEnvelope,
  AssessmentListResponse,
  AssessmentQueryParams,
  AssessmentResponse,
  CreateAssessmentPayload,
  PredictShuoPayload,
  RubricScoresPayload,
  SaveAssessmentResult,
  UpdateAssessmentPayload,
} from '../../types/assessment.types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'https://haoxing-core-api.vercel.app/')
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

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);

  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    const detail =
      payload?.errors && Object.keys(payload.errors).length > 0
        ? `${payload.message}: ${Object.values(payload.errors).flat().join(', ')}`
        : payload?.message || `Request gagal dengan status ${response.status}`;
    throw new Error(detail);
  }

  return payload.data;
}

function buildQueryString(params?: AssessmentQueryParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();

  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.studentId?.trim()) searchParams.set('studentId', params.studentId.trim());
  if (params.registrationId?.trim()) searchParams.set('registrationId', params.registrationId.trim());
  if (params.assessmentType) searchParams.set('assessmentType', params.assessmentType);
  if (params.evaluatorId?.trim()) searchParams.set('evaluatorId', params.evaluatorId.trim());
  if (params.isValidated) searchParams.set('isValidated', params.isValidated);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const assessmentsService = {
  getAll(params?: AssessmentQueryParams): Promise<AssessmentListResponse> {
    return requestJson<AssessmentListResponse>(`/api/v1/assessments${buildQueryString(params)}`);
  },

  getById(id: string): Promise<AssessmentResponse> {
    return requestJson<AssessmentResponse>(`/api/v1/assessments/${encodeURIComponent(id)}`);
  },

  create(payload: CreateAssessmentPayload): Promise<SaveAssessmentResult> {
    return requestJson<SaveAssessmentResult>('/api/v1/assessments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateAssessmentPayload): Promise<SaveAssessmentResult> {
    return requestJson<SaveAssessmentResult>(`/api/v1/assessments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<AssessmentResponse> {
    return requestJson<AssessmentResponse>(`/api/v1/assessments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  predictLevel(payload: PredictShuoPayload): Promise<AiPredictionResult> {
    return requestJson<AiPredictionResult>('/api/v1/assessments/predict-level', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  predictHsk(payload: RubricScoresPayload): Promise<AiPredictionResult> {
    return requestJson<AiPredictionResult>('/api/v1/assessments/predict-hsk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};