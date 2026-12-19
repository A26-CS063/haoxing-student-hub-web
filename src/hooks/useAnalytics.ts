import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage } from '@/lib/api/apiError';
import { downloadCleanDatasetZip, getAnalyticsOverview } from '@/services/analytics/analyticsService';
import type { AnalyticsPeriodOption } from '@/types/analytics.types';

export function useAnalyticsOverviewQuery(period: AnalyticsPeriodOption = '6m') {
  return useQuery({
    queryKey: ['analytics', 'overview', period],
    queryFn: () => getAnalyticsOverview({ period }),
  });
}

export function useDownloadDatasetMutation() {
  return useMutation({
    mutationFn: downloadCleanDatasetZip,
    onSuccess: () => {
      toast.success('Dataset bersih (.zip) berhasil diunduh.');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Gagal mengunduh dataset.'));
    },
  });
}
