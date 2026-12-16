import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { faqService } from '@/services/faq/faqService';
import type { AskFaqPayload, FaqHistoryQueryParams } from '@/types/faq.types';

export function useFaqHistoryQuery(params: FaqHistoryQueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.faq.history(params),
    queryFn: () => faqService.getHistories(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useFaqMutations() {
  const queryClient = useQueryClient();

  const askFaq = useMutation({
    mutationFn: (payload: AskFaqPayload) => faqService.ask(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.faq.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal memproses pertanyaan FAQ.'));
      void queryClient.invalidateQueries({
        queryKey: queryKeys.faq.all,
      });
    },
  });

  const deleteFaqHistory = useMutation({
    mutationFn: (id: string) => faqService.deleteHistory(id),
    onSuccess: () => {
      toast.success('Riwayat FAQ berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.faq.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus riwayat FAQ.')),
  });

  return {
    askFaq,
    deleteFaqHistory,
  };
}
