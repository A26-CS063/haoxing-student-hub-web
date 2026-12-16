import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/axiosClient';
import type {
  CreateReviewPayload,
  ReviewListResponse,
  ReviewQueryParams,
  ReviewResponse,
  UpdateReviewPayload,
} from '@/types/review.types';

export const reviewsService = {
  getAll(params?: ReviewQueryParams): Promise<ReviewListResponse> {
    return apiGet<ReviewListResponse>('/reviews', { params });
  },

  getById(id: string): Promise<ReviewResponse> {
    return apiGet<ReviewResponse>(`/reviews/${encodeURIComponent(id)}`);
  },

  create(payload: CreateReviewPayload): Promise<ReviewResponse> {
    return apiPost<ReviewResponse>('/reviews', payload);
  },

  update(id: string, payload: UpdateReviewPayload): Promise<ReviewResponse> {
    return apiPatch<ReviewResponse>(`/reviews/${encodeURIComponent(id)}`, payload);
  },

  delete(id: string): Promise<ReviewResponse> {
    return apiDelete<ReviewResponse>(`/reviews/${encodeURIComponent(id)}`);
  },
};
