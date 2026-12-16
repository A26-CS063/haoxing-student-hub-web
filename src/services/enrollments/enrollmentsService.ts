import { apiDelete, apiGet, apiPost } from '@/lib/api/axiosClient';
import type {
  CreateEnrollmentPayload,
  EnrollmentCheckResult,
  EnrollmentListResponse,
  EnrollmentQueryParams,
  EnrollmentResult,
} from '@/types/enrollment.types';

export interface CheckConflictParams {
  studentId: string;
  classId: string;
}

export const enrollmentsService = {
  getAll(params?: EnrollmentQueryParams): Promise<EnrollmentListResponse> {
    return apiGet<EnrollmentListResponse>('/enrollments', { params });
  },

  checkConflict(params: CheckConflictParams): Promise<EnrollmentCheckResult> {
    return apiGet<EnrollmentCheckResult>('/enrollments/check-conflict', {
      params: {
        studentId: params.studentId.trim(),
        classId: params.classId.trim(),
      },
    });
  },

  create(payload: CreateEnrollmentPayload): Promise<EnrollmentResult> {
    return apiPost<EnrollmentResult>('/enrollments', payload);
  },

  delete(id: string): Promise<void> {
    return apiDelete<void>(`/enrollments/${encodeURIComponent(id)}`);
  },
};
