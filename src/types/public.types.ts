import type { ProgramQueryParams, ProgramResponse } from '@/types/program.types';
import type { ClassQueryParams, ClassScheduleSummary } from '@/types/class.types';

export type PublicProgramsQueryParams = ProgramQueryParams;
export type PublicProgramItem = ProgramResponse;

export type PublicClassesQueryParams = ClassQueryParams;
export type PublicClassItem = ClassScheduleSummary;

export interface PublicFaqAskPayload {
  question: string;
  studentId?: string;
  email?: string;
  name?: string;
}

export interface PublicFaqAskResponse {
  faqId?: string;
  question: string;
  answer?: string | null;
  status?: string;
  createdAt?: string;
}

export interface PublicApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}