import { ApiClientError } from '@/lib/api/apiError';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/axiosClient';
import type {
  ClassListResponse,
  ClassQueryParams,
  ClassScheduleDetail,
  ClassScheduleSummary,
  CreateClassPayload,
  UpdateClassPayload,
} from '@/types/class.types';

export { ApiClientError as ClassRequestError };

export const classesService = {
  getAll(params?: ClassQueryParams): Promise<ClassListResponse> {
    return apiGet<ClassListResponse>('/classes', { params });
  },

  getById(id: string): Promise<ClassScheduleDetail> {
    return apiGet<ClassScheduleDetail>(`/classes/${encodeURIComponent(id)}`);
  },

  create(payload: CreateClassPayload): Promise<ClassScheduleSummary> {
    return apiPost<ClassScheduleSummary>('/classes', payload);
  },

  update(id: string, payload: UpdateClassPayload): Promise<ClassScheduleSummary> {
    return apiPatch<ClassScheduleSummary>(`/classes/${encodeURIComponent(id)}`, payload);
  },

  delete(id: string): Promise<void> {
    return apiDelete<void>(`/classes/${encodeURIComponent(id)}`);
  },
};
