import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/axiosClient';
import type {
  CreatePeriodPayload,
  CreateProgramPayload,
  CreateTeacherPayload,
  PeriodResponse,
  ProgramQueryParams,
  ProgramResponse,
  TeacherResponse,
  UpdatePeriodPayload,
  UpdateProgramPayload,
  UpdateTeacherPayload,
} from '@/types/program.types';

export const programsService = {
  getAll(params?: ProgramQueryParams): Promise<ProgramResponse[]> {
    return apiGet<ProgramResponse[]>('/programs', { params });
  },

  getById(id: string): Promise<ProgramResponse> {
    return apiGet<ProgramResponse>(`/programs/${encodeURIComponent(id)}`);
  },

  create(payload: CreateProgramPayload): Promise<ProgramResponse> {
    return apiPost<ProgramResponse>('/programs', payload);
  },

  update(id: string, payload: UpdateProgramPayload): Promise<ProgramResponse> {
    return apiPatch<ProgramResponse>(`/programs/${encodeURIComponent(id)}`, payload);
  },

  delete(id: string): Promise<ProgramResponse> {
    return apiDelete<ProgramResponse>(`/programs/${encodeURIComponent(id)}`);
  },

  getTeachers(): Promise<TeacherResponse[]> {
    return apiGet<TeacherResponse[]>('/programs/teachers');
  },

  getTeacherById(id: string): Promise<TeacherResponse> {
    return apiGet<TeacherResponse>(`/programs/teachers/${encodeURIComponent(id)}`);
  },

  createTeacher(payload: CreateTeacherPayload): Promise<TeacherResponse> {
    return apiPost<TeacherResponse>('/programs/teachers', payload);
  },

  updateTeacher(id: string, payload: UpdateTeacherPayload): Promise<TeacherResponse> {
    return apiPatch<TeacherResponse>(`/programs/teachers/${encodeURIComponent(id)}`, payload);
  },

  deleteTeacher(id: string): Promise<TeacherResponse> {
    return apiDelete<TeacherResponse>(`/programs/teachers/${encodeURIComponent(id)}`);
  },

  getPeriods(): Promise<PeriodResponse[]> {
    return apiGet<PeriodResponse[]>('/programs/periods');
  },

  getPeriodById(id: string): Promise<PeriodResponse> {
    return apiGet<PeriodResponse>(`/programs/periods/${encodeURIComponent(id)}`);
  },

  createPeriod(payload: CreatePeriodPayload): Promise<PeriodResponse> {
    return apiPost<PeriodResponse>('/programs/periods', payload);
  },

  updatePeriod(id: string, payload: UpdatePeriodPayload): Promise<PeriodResponse> {
    return apiPatch<PeriodResponse>(`/programs/periods/${encodeURIComponent(id)}`, payload);
  },

  deletePeriod(id: string): Promise<PeriodResponse> {
    return apiDelete<PeriodResponse>(`/programs/periods/${encodeURIComponent(id)}`);
  },
};
