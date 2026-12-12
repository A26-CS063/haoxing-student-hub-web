export type PaymentMethodType = 'tunai' | 'qris' | 'transfer';
export type PaymentKindType = 'dp' | 'pelunasan';
export type TransactionTypeValue = 'masuk' | 'keluar';
export type LedgerCategoryType =
  | 'pembayaran_siswa'
  | 'sewa_studio'
  | 'internet_listrik'
  | 'iklan'
  | 'gaji_pengajar'
  | 'operasional_lain';
export type FinanceExportType = 'ledger' | 'payments';
export type FinanceUserRole = 'admin' | 'pemilik' | string;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  tunai: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
};

export const PAYMENT_KIND_LABELS: Record<PaymentKindType, string> = {
  dp: 'DP (Uang Muka)',
  pelunasan: 'Pelunasan',
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionTypeValue, string> = {
  masuk: 'Pemasukan',
  keluar: 'Pengeluaran',
};

export const LEDGER_CATEGORY_LABELS: Record<LedgerCategoryType, string> = {
  pembayaran_siswa: 'Pembayaran Siswa',
  sewa_studio: 'Sewa Studio',
  internet_listrik: 'Internet & Listrik',
  iklan: 'Iklan & Promosi',
  gaji_pengajar: 'Gaji Pengajar',
  operasional_lain: 'Operasional Lainnya',
};

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FinancePeriodFilter {
  month: string | null;
  year: string | null;
  startDate: string | null;
  endDate: string | null;
}

// ==========================================
// PAYMENTS
// ==========================================

export interface PaymentResponse {
  paymentId: string;
  registrationId: string;
  studentId: string;
  studentName: string | null;
  paidDate: string; // YYYY-MM-DD
  amountIdr: string;
  method: PaymentMethodType;
  paymentKind: PaymentKindType;
  recordedBy: string | null;
  ledgerTxId: string | null;
}

export interface PaymentDetailResponse extends PaymentResponse {
  registrationTotalPriceIdr: string;
  totalPaidForRegistrationIdr: string;
  remainingBalanceIdr: string;
}

export interface PaymentListResponse {
  payments: PaymentResponse[];
  totalPaidAmountIdr: string;
  pagination: PaginationMeta;
}

export interface CreatePaymentPayload {
  registrationId: string;
  studentId?: string;
  paidDate?: string;
  amountIdr: number;
  method: PaymentMethodType;
  paymentKind: PaymentKindType;
  description?: string;
}

export interface CreatePaymentResult {
  payment: PaymentDetailResponse;
  ledgerEntry: LedgerResponse;
}

export interface PaymentQueryParams {
  search?: string;
  registrationId?: string;
  studentId?: string;
  method?: PaymentMethodType;
  paymentKind?: PaymentKindType;
  month?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// ==========================================
// LEDGER (CASHBOOK)
// ==========================================

export interface LedgerResponse {
  txId: string;
  txDate: string; // YYYY-MM-DD
  txType: TransactionTypeValue;
  category: LedgerCategoryType;
  description: string;
  amountIdr: string;
  paymentId: string | null;
}

export interface LedgerTotals {
  totalIncomeIdr: string;
  totalExpenseIdr: string;
  netCashflowIdr: string;
}

export interface LedgerListResponse {
  transactions: LedgerResponse[];
  totals: LedgerTotals;
  pagination: PaginationMeta;
}

export interface CreateLedgerPayload {
  txDate?: string;
  txType: TransactionTypeValue;
  category: LedgerCategoryType;
  description: string;
  amountIdr: number;
}

export interface UpdateLedgerPayload {
  txDate?: string;
  txType?: TransactionTypeValue;
  category?: LedgerCategoryType;
  description?: string;
  amountIdr?: number;
}

export interface LedgerQueryParams {
  search?: string;
  txType?: TransactionTypeValue;
  category?: LedgerCategoryType;
  month?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// ==========================================
// REFUNDS
// ==========================================

export interface RefundResponse {
  refundId: string;
  registrationId: string;
  studentId: string;
  studentName: string | null;
  requestDate: string; // YYYY-MM-DD
  reason: string;
  hasAttendedClass: boolean;
  isEligible: boolean;
  noRefundPolicy: boolean;
  notes: string | null;
}

export interface RefundSummary {
  total: number;
  eligible: number;
  ineligible: number;
}

export interface RefundListResponse {
  refunds: RefundResponse[];
  summary: RefundSummary;
  pagination: PaginationMeta;
}

export interface CreateRefundPayload {
  registrationId: string;
  studentId?: string;
  requestDate?: string;
  reason: string;
  hasAttendedClass?: boolean;
  notes?: string | null;
}

export interface UpdateRefundPayload {
  hasAttendedClass?: boolean;
  isEligible?: boolean;
  notes?: string | null;
}

export interface RefundQueryParams {
  search?: string;
  registrationId?: string;
  studentId?: string;
  hasAttendedClass?: boolean | 'true' | 'false';
  isEligible?: boolean | 'true' | 'false';
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// ==========================================
// REPORTS & PRINT
// ==========================================

export interface FinanceCategoryBreakdown {
  category: LedgerCategoryType;
  incomeIdr: string;
  expenseIdr: string;
  transactionCount: number;
}

export interface FinanceMonthlyTrendItem {
  month: string; // YYYY-MM
  incomeIdr: string;
  expenseIdr: string;
  netCashflowIdr: string;
  transactionCount: number;
}

export interface FinanceMethodBreakdownItem {
  count: number;
  amountIdr: string;
}

export interface FinancePaymentsSummary {
  totalPaymentsCount: number;
  totalPaymentsAmountIdr: string;
  byMethod: Record<PaymentMethodType, FinanceMethodBreakdownItem>;
  byKind: Record<PaymentKindType, FinanceMethodBreakdownItem>;
}

export interface FinanceRefundStats {
  totalRequests: number;
  eligibleCount: number;
  ineligibleCount: number;
}

export interface FinanceTotalsSummary extends LedgerTotals {
  transactionCount: number;
}

export interface FinanceMonthlySummaryResponse {
  period: FinancePeriodFilter;
  totals: FinanceTotalsSummary;
  payments: FinancePaymentsSummary;
  breakdownByCategory: FinanceCategoryBreakdown[];
  monthlyTrend: FinanceMonthlyTrendItem[];
  refundStats: FinanceRefundStats;
}

export interface FinanceReportQueryParams {
  month?: string;
  year?: string;
  startDate?: string;
  endDate?: string;
  txType?: TransactionTypeValue;
  category?: LedgerCategoryType;
  exportType?: FinanceExportType;
}

export interface FinancePrintReportPayload {
  title: string;
  institution: {
    name: string;
    address: string;
  };
  generatedAt: string;
  generatedBy: {
    userId: string;
    email: string;
    role: FinanceUserRole;
  };
  period: FinancePeriodFilter;
  summary: FinanceTotalsSummary;
  categoryBreakdown: FinanceCategoryBreakdown[];
  paymentsBreakdown: FinancePaymentsSummary;
  refundStats: FinanceRefundStats;
  transactions: LedgerResponse[];
  signatureBlock: {
    preparedByLabel: string;
    approvedByLabel: string;
  };
}