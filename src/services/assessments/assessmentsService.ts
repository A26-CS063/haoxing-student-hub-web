import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/axiosClient';
import type {
  AiPredictionResult,
  AssessmentListResponse,
  AssessmentQueryParams,
  AssessmentResponse,
  CreateAssessmentPayload,
  PredictLevelPayload,
  PredictShuoPayload,
  RubricIndonesianScoresPayload,
  RubricScoresPayload,
  SaveAssessmentResult,
  UpdateAssessmentPayload,
} from '@/types/assessment.types';

export const assessmentsService = {
  getAll(params?: AssessmentQueryParams): Promise<AssessmentListResponse> {
    return apiGet<AssessmentListResponse>('/assessments', { params });
  },

  getById(id: string): Promise<AssessmentResponse> {
    return apiGet<AssessmentResponse>(`/assessments/${encodeURIComponent(id)}`);
  },

  create(payload: CreateAssessmentPayload): Promise<SaveAssessmentResult> {
    return apiPost<SaveAssessmentResult>('/assessments', payload);
  },

  update(id: string, payload: UpdateAssessmentPayload): Promise<SaveAssessmentResult> {
    return apiPatch<SaveAssessmentResult>(`/assessments/${encodeURIComponent(id)}`, payload);
  },

  delete(id: string): Promise<AssessmentResponse> {
    return apiDelete<AssessmentResponse>(`/assessments/${encodeURIComponent(id)}`);
  },

  predictLevel(payload: PredictShuoPayload | PredictLevelPayload): Promise<AiPredictionResult> {
    return apiPost<AiPredictionResult>('/assessments/predict-level', payload);
  },

  predictHsk(payload: RubricScoresPayload | RubricIndonesianScoresPayload): Promise<AiPredictionResult> {
    return apiPost<AiPredictionResult>('/assessments/predict-hsk', payload);
  },
};
