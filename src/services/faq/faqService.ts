import { apiDelete, apiGet, apiPost } from '@/lib/api/axiosClient';
import type {
  AskFaqPayload,
  FaqAskResult,
  FaqHistoryListResponse,
  FaqHistoryQueryParams,
  FaqHistoryRecord,
} from '@/types/faq.types';

const FAQ_TIMEOUT_MS = 45_000;

export const faqService = {
  ask(payload: AskFaqPayload): Promise<FaqAskResult> {
    return apiPost<FaqAskResult>(
      '/faq',
      {
        pertanyaan: payload.pertanyaan.trim(),
      },
      {
        timeout: FAQ_TIMEOUT_MS,
      },
    );
  },

  getHistories(params?: FaqHistoryQueryParams): Promise<FaqHistoryListResponse> {
    return apiGet<FaqHistoryListResponse>('/faq/history', { params });
  },

  getHistoryById(id: string): Promise<FaqHistoryRecord> {
    return apiGet<FaqHistoryRecord>(`/faq/history/${encodeURIComponent(id)}`);
  },

  deleteHistory(id: string): Promise<FaqHistoryRecord> {
    return apiDelete<FaqHistoryRecord>(`/faq/history/${encodeURIComponent(id)}`);
  },
};
