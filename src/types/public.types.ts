import type { ProgramQueryParams, ProgramResponse } from '@/types/program.types';
import type { ClassQueryParams, ClassScheduleSummary } from '@/types/class.types';

export type PublicProgramsQueryParams = ProgramQueryParams;
export type PublicProgramItem = ProgramResponse;

export type PublicClassesQueryParams = ClassQueryParams;
export type PublicClassItem = ClassScheduleSummary;

export type PublicFaqAskPayload =
  | {
      pertanyaan: string;
      question?: string;
    }
  | {
      pertanyaan?: string;
      question: string;
    };

export interface PublicFaqAskResponse {
  faqId?: string;
  pertanyaan?: string;
  jawaban?: string;
  question?: string;
  answer?: string | null;
  sumber?: string[];
  mode?: string | null;
  status?: string;
  responseTimeMs?: number;
  createdAt?: string;
}

export interface PublicApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}
