export type FaqQueryStatusType = 'success' | 'failed';

export interface FaqAskResult {
  faqId: string;
  pertanyaan: string;
  jawaban: string;
  sumber: string[];
  mode: string | null;
  status: 'success';
  responseTimeMs: number;
  createdAt: string;
}

export interface FaqHistoryRecord {
  faqId: string;
  pertanyaan: string;
  jawaban: string | null;
  sumber: string[];
  mode: string | null;
  status: FaqQueryStatusType;
  errorMessage: string | null;
  responseTimeMs: number | null;
  clientIp: string | null;
  requestedById: string | null;
  requestedByEmail: string | null;
  createdAt: string;
}

export interface FaqHistorySummary {
  total: number;
  successCount: number;
  failedCount: number;
  averageResponseTimeMs: number;
}

export interface FaqHistoryPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FaqHistoryListResponse {
  histories: FaqHistoryRecord[];
  summary: FaqHistorySummary;
  pagination: FaqHistoryPagination;
}

export interface AskFaqPayload {
  pertanyaan: string;
}

export interface FaqHistoryQueryParams {
  search?: string;
  status?: FaqQueryStatusType | '';
  mode?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  page?: number;
  limit?: number;
}

export interface FaqApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}