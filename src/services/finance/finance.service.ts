import { apiDelete, apiGet, apiPatch, apiPost, axiosClient } from '@/lib/api/axiosClient';
import type {
  CreateLedgerPayload,
  CreatePaymentPayload,
  CreatePaymentResult,
  CreateRefundPayload,
  FinanceMonthlySummaryResponse,
  FinancePrintReportPayload,
  FinanceReportQueryParams,
  LedgerListResponse,
  LedgerQueryParams,
  LedgerResponse,
  PaymentDetailResponse,
  PaymentListResponse,
  PaymentQueryParams,
  PaymentResponse,
  RefundListResponse,
  RefundQueryParams,
  RefundResponse,
  UpdateLedgerPayload,
  UpdateRefundPayload,
} from '@/types/finance.types';

export const financeService = {
  getPayments(params?: PaymentQueryParams): Promise<PaymentListResponse> {
    return apiGet<PaymentListResponse>('/finance/payments', { params });
  },

  getPaymentById(id: string): Promise<PaymentDetailResponse> {
    return apiGet<PaymentDetailResponse>(`/finance/payments/${encodeURIComponent(id)}`);
  },

  createPayment(payload: CreatePaymentPayload): Promise<CreatePaymentResult> {
    return apiPost<CreatePaymentResult>('/finance/payments', payload);
  },

  deletePayment(id: string): Promise<PaymentResponse> {
    return apiDelete<PaymentResponse>(`/finance/payments/${encodeURIComponent(id)}`);
  },

  getLedger(params?: LedgerQueryParams): Promise<LedgerListResponse> {
    return apiGet<LedgerListResponse>('/finance/ledger', { params });
  },

  getLedgerById(id: string): Promise<LedgerResponse> {
    return apiGet<LedgerResponse>(`/finance/ledger/${encodeURIComponent(id)}`);
  },

  createLedger(payload: CreateLedgerPayload): Promise<LedgerResponse> {
    return apiPost<LedgerResponse>('/finance/ledger', payload);
  },

  updateLedger(id: string, payload: UpdateLedgerPayload): Promise<LedgerResponse> {
    return apiPatch<LedgerResponse>(`/finance/ledger/${encodeURIComponent(id)}`, payload);
  },

  deleteLedger(id: string): Promise<LedgerResponse> {
    return apiDelete<LedgerResponse>(`/finance/ledger/${encodeURIComponent(id)}`);
  },

  getRefunds(params?: RefundQueryParams): Promise<RefundListResponse> {
    return apiGet<RefundListResponse>('/finance/refunds', { params });
  },

  getRefundById(id: string): Promise<RefundResponse> {
    return apiGet<RefundResponse>(`/finance/refunds/${encodeURIComponent(id)}`);
  },

  createRefund(payload: CreateRefundPayload): Promise<RefundResponse> {
    return apiPost<RefundResponse>('/finance/refunds', payload);
  },

  updateRefund(id: string, payload: UpdateRefundPayload): Promise<RefundResponse> {
    return apiPatch<RefundResponse>(`/finance/refunds/${encodeURIComponent(id)}`, payload);
  },

  getMonthlySummary(params?: FinanceReportQueryParams): Promise<FinanceMonthlySummaryResponse> {
    return apiGet<FinanceMonthlySummaryResponse>('/finance/reports/summary', { params });
  },

  async downloadCsv(params?: FinanceReportQueryParams): Promise<void> {
    const response = await axiosClient.get<Blob>('/finance/reports/export', {
      params,
      responseType: 'blob',
      headers: {
        Accept: 'text/csv',
      },
    });

    const disposition = response.headers['content-disposition'] as string | undefined;
    const filenameMatch = disposition?.match(/filename="?([^"]+)"?/i);
    const exportType = params?.exportType || 'ledger';
    const fallbackName = `laporan-${exportType}-${params?.month || params?.year || 'all'}.csv`;
    const filename = filenameMatch?.[1] || fallbackName;

    const objectUrl = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },

  getPrintReport(params?: FinanceReportQueryParams): Promise<FinancePrintReportPayload> {
    return apiGet<FinancePrintReportPayload>('/finance/reports/print', { params });
  },
};
