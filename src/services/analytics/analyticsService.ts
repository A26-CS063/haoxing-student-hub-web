import { apiGet, axiosClient } from '@/lib/api/axiosClient';
import type { AnalyticsPeriodOption, DashboardAnalyticsPayload } from '@/types/analytics.types';

export interface AnalyticsOverviewParams {
  period?: AnalyticsPeriodOption;
  startDate?: string;
  endDate?: string;
}

export async function getAnalyticsOverview(params?: AnalyticsOverviewParams): Promise<DashboardAnalyticsPayload> {
  return apiGet<DashboardAnalyticsPayload>('/analytics/overview', { params });
}

export async function downloadCleanDatasetZip(): Promise<void> {
  const response = await axiosClient.get<Blob>('/export/dataset', {
    responseType: 'blob',
    headers: {
      Accept: 'application/zip',
    },
  });

  const disposition = response.headers['content-disposition'] as string | undefined;
  const filenameMatch = disposition?.match(/filename="?([^"]+)"?/i);
  const fallbackName = `haoxing_data_bersih_${new Date().toISOString().slice(0, 10)}.zip`;
  const filename = filenameMatch?.[1] || fallbackName;

  const objectUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
