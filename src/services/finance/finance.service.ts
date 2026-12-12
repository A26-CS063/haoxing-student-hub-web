import { SESSION_KEY } from '../auth/sessionStore';
import {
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
} from '../../types/finance.types';

const rawBase = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://haoxing-core-api.vercel.app/api/v1'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawBase.endsWith('/api/v1')
  ? rawBase
  : `${rawBase}/api/v1`;

const FINANCE_BASE = `${API_BASE_URL}/finance`;

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const rawSession = window.localStorage.getItem(SESSION_KEY);
    if (rawSession) {
      const parsed = JSON.parse(rawSession) as {
        accessToken?: string;
        expiresAt?: number;
      };
      if (typeof parsed.expiresAt === 'number' && Date.now() >= parsed.expiresAt) {
        return null;
      }
      const token = String(parsed.accessToken ?? '').trim();
      if (token) return token.replace(/^Bearer\s+/i, '').trim();
    }
  } catch {
    // Abaikan jika gagal parse session
  }

  return (
    window.localStorage.getItem('token') ||
    window.localStorage.getItem('accessToken') ||
    window.sessionStorage.getItem('token')
  );
}

function buildHeaders(includeJson = true): HeadersInit {
  const token = getAuthToken();
  return {
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...buildHeaders(Boolean(init?.body)),
      ...(init?.headers || {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    const firstFieldError = payload?.errors
      ? Object.values(payload.errors).flat()[0]
      : undefined;
    throw new Error(
      firstFieldError || payload?.message || `Permintaan gagal (${response.status})`
    );
  }

  return payload.data;
}

export const financeService = {
  // ==========================================
  // PAYMENTS
  // ==========================================

  getPayments(params?: PaymentQueryParams): Promise<PaymentListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return requestJson<PaymentListResponse>(`${FINANCE_BASE}/payments${qs}`);
  },

  getPaymentById(id: string): Promise<PaymentDetailResponse> {
    return requestJson<PaymentDetailResponse>(
      `${FINANCE_BASE}/payments/${encodeURIComponent(id)}`
    );
  },

  createPayment(payload: CreatePaymentPayload): Promise<CreatePaymentResult> {
    return requestJson<CreatePaymentResult>(`${FINANCE_BASE}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deletePayment(id: string): Promise<PaymentResponse> {
    return requestJson<PaymentResponse>(
      `${FINANCE_BASE}/payments/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      }
    );
  },

  // ==========================================
  // LEDGER (CASHBOOK)
  // ==========================================

  getLedger(params?: LedgerQueryParams): Promise<LedgerListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return requestJson<LedgerListResponse>(`${FINANCE_BASE}/ledger${qs}`);
  },

  getLedgerById(id: string): Promise<LedgerResponse> {
    return requestJson<LedgerResponse>(
      `${FINANCE_BASE}/ledger/${encodeURIComponent(id)}`
    );
  },

  createLedger(payload: CreateLedgerPayload): Promise<LedgerResponse> {
    return requestJson<LedgerResponse>(`${FINANCE_BASE}/ledger`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateLedger(id: string, payload: UpdateLedgerPayload): Promise<LedgerResponse> {
    return requestJson<LedgerResponse>(
      `${FINANCE_BASE}/ledger/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  deleteLedger(id: string): Promise<LedgerResponse> {
    return requestJson<LedgerResponse>(
      `${FINANCE_BASE}/ledger/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      }
    );
  },

  // ==========================================
  // REFUNDS
  // ==========================================

  getRefunds(params?: RefundQueryParams): Promise<RefundListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return requestJson<RefundListResponse>(`${FINANCE_BASE}/refunds${qs}`);
  },

  getRefundById(id: string): Promise<RefundResponse> {
    return requestJson<RefundResponse>(
      `${FINANCE_BASE}/refunds/${encodeURIComponent(id)}`
    );
  },

  createRefund(payload: CreateRefundPayload): Promise<RefundResponse> {
    return requestJson<RefundResponse>(`${FINANCE_BASE}/refunds`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateRefund(id: string, payload: UpdateRefundPayload): Promise<RefundResponse> {
    return requestJson<RefundResponse>(
      `${FINANCE_BASE}/refunds/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  // ==========================================
  // REPORTS, EXPORT CSV & PRINT
  // ==========================================

  getMonthlySummary(
    params?: FinanceReportQueryParams
  ): Promise<FinanceMonthlySummaryResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return requestJson<FinanceMonthlySummaryResponse>(
      `${FINANCE_BASE}/reports/summary${qs}`
    );
  },

  async downloadCsv(params?: FinanceReportQueryParams): Promise<void> {
    const qs = buildQueryString(params as Record<string, unknown>);
    const response = await fetch(`${FINANCE_BASE}/reports/export${qs}`, {
      headers: buildHeaders(false),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => null);
      throw new Error(errJson?.message || 'Gagal mengekspor laporan CSV');
    }

    const blob = await response.blob();
    const disposition = response.headers.get('Content-Disposition');
    const filenameMatch = disposition?.match(/filename="?([^"]+)"?/i);
    const exportType = params?.exportType || 'ledger';
    const fallbackName = `laporan-${exportType}-${params?.month || params?.year || 'all'}.csv`;
    const filename = filenameMatch?.[1] || fallbackName;

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },

  getPrintReport(
    params?: FinanceReportQueryParams
  ): Promise<FinancePrintReportPayload> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return requestJson<FinancePrintReportPayload>(
      `${FINANCE_BASE}/reports/print${qs}`
    );
  },
};