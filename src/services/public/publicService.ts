import { apiGet, apiPost } from '@/lib/api/axiosClient';
import type {
  PublicClassesQueryParams,
  PublicClassItem,
  PublicFaqAskPayload,
  PublicFaqAskResponse,
  PublicProgramItem,
  PublicProgramsQueryParams,
} from '@/types/public.types';

const FAQ_TIMEOUT_MS = 45_000;

export const publicService = {
  getPrograms(params?: PublicProgramsQueryParams): Promise<PublicProgramItem[]> {
    return apiGet<PublicProgramItem[]>('/public/programs', { params });
  },

  getClasses(params?: PublicClassesQueryParams): Promise<{
    classes: PublicClassItem[];
    pagination: {
      page: number;
      limit: number;
      totalItems: number;
      totalPages: number;
    };
  }> {
    return apiGet('/public/classes', { params });
  },

  askFaq(payload: PublicFaqAskPayload): Promise<PublicFaqAskResponse> {
    const pertanyaan = (payload.pertanyaan ?? payload.question ?? '').trim();
    return apiPost<PublicFaqAskResponse>(
      '/public/faq',
      {
        pertanyaan,
      },
      {
        timeout: FAQ_TIMEOUT_MS,
      },
    );
  },
};
