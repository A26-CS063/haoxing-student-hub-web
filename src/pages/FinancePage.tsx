import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { financeService } from '@/services/finance/finance.service';
import {
  CreateLedgerPayload,
  CreatePaymentPayload,
  CreateRefundPayload,
  FinanceMonthlySummaryResponse,
  LEDGER_CATEGORY_LABELS,
  LedgerCategoryType,
  LedgerListResponse,
  LedgerResponse,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PaymentDetailResponse,
  PaymentKindType,
  PaymentListResponse,
  PaymentMethodType,
  RefundListResponse,
  RefundResponse,
  TRANSACTION_TYPE_LABELS,
  TransactionTypeValue,
} from '@/types/finance.types';

type FinanceTab = 'overview' | 'ledger' | 'payments' | 'refunds';

function formatRupiah(value: string | number | null | undefined): string {
  const numeric = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(numeric)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

function getCurrentMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export const FinancePage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [activeTab, setActiveTab] = useState<FinanceTab>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Overview / Summary state
  const [summary, setSummary] = useState<FinanceMonthlySummaryResponse | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  // Ledger state
  const [ledgerData, setLedgerData] = useState<LedgerListResponse | null>(null);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTxType, setLedgerTxType] = useState<TransactionTypeValue | ''>('');
  const [ledgerCategory, setLedgerCategory] = useState<LedgerCategoryType | ''>('');
  const [ledgerPage, setLedgerPage] = useState(1);

  // Payments state
  const [paymentsData, setPaymentsData] = useState<PaymentListResponse | null>(null);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType | ''>('');
  const [paymentKind, setPaymentKind] = useState<PaymentKindType | ''>('');
  const [paymentPage, setPaymentPage] = useState(1);
  const [selectedPaymentDetail, setSelectedPaymentDetail] =
    useState<PaymentDetailResponse | null>(null);

  // Refunds state
  const [refundsData, setRefundsData] = useState<RefundListResponse | null>(null);
  const [loadingRefunds, setLoadingRefunds] = useState(false);
  const [refundSearch, setRefundSearch] = useState('');
  const [refundEligibility, setRefundEligibility] = useState<'' | 'true' | 'false'>('');
  const [refundPage, setRefundPage] = useState(1);

  // Modals state
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [editingLedger, setEditingLedger] = useState<LedgerResponse | null>(null);
  const [ledgerForm, setLedgerForm] = useState<CreateLedgerPayload>({
    txDate: new Date().toISOString().slice(0, 10),
    txType: 'keluar',
    category: 'operasional_lain',
    description: '',
    amountIdr: 0,
  });

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState<CreatePaymentPayload>({
    registrationId: '',
    paidDate: new Date().toISOString().slice(0, 10),
    amountIdr: 0,
    method: 'transfer',
    paymentKind: 'dp',
    description: '',
  });

  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundForm, setRefundForm] = useState<CreateRefundPayload>({
    registrationId: '',
    requestDate: new Date().toISOString().slice(0, 10),
    reason: '',
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [printingReport, setPrintingReport] = useState(false);

  const showSuccess = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await financeService.getMonthlySummary({
        month: selectedMonth || undefined,
      });
      setSummary(data);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal memuat ringkasan keuangan');
    } finally {
      setLoadingSummary(false);
    }
  }, [selectedMonth]);

  const fetchLedger = useCallback(async () => {
    setLoadingLedger(true);
    try {
      const data = await financeService.getLedger({
        search: ledgerSearch || undefined,
        txType: ledgerTxType || undefined,
        category: ledgerCategory || undefined,
        month: selectedMonth || undefined,
        page: ledgerPage,
        limit: 20,
      });
      setLedgerData(data);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal memuat buku kas');
    } finally {
      setLoadingLedger(false);
    }
  }, [ledgerSearch, ledgerTxType, ledgerCategory, selectedMonth, ledgerPage]);

  const fetchPayments = useCallback(async () => {
    setLoadingPayments(true);
    try {
      const data = await financeService.getPayments({
        search: paymentSearch || undefined,
        method: paymentMethod || undefined,
        paymentKind: paymentKind || undefined,
        month: selectedMonth || undefined,
        page: paymentPage,
        limit: 20,
      });
      setPaymentsData(data);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal memuat daftar pembayaran');
    } finally {
      setLoadingPayments(false);
    }
  }, [paymentSearch, paymentMethod, paymentKind, selectedMonth, paymentPage]);

  const fetchRefunds = useCallback(async () => {
    setLoadingRefunds(true);
    try {
      const data = await financeService.getRefunds({
        search: refundSearch || undefined,
        isEligible: refundEligibility || undefined,
        page: refundPage,
        limit: 20,
      });
      setRefundsData(data);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal memuat pengajuan refund');
    } finally {
      setLoadingRefunds(false);
    }
  }, [refundSearch, refundEligibility, refundPage]);

  useEffect(() => {
    setGlobalError(null);
    void fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    if (activeTab === 'ledger') void fetchLedger();
  }, [activeTab, fetchLedger]);

  useEffect(() => {
    if (activeTab === 'payments') void fetchPayments();
  }, [activeTab, fetchPayments]);

  useEffect(() => {
    if (activeTab === 'refunds') void fetchRefunds();
  }, [activeTab, fetchRefunds]);

  const refreshAll = () => {
    setGlobalError(null);
    void fetchSummary();
    if (activeTab === 'ledger') void fetchLedger();
    if (activeTab === 'payments') void fetchPayments();
    if (activeTab === 'refunds') void fetchRefunds();
  };

  // ==========================================
  // LEDGER HANDLERS
  // ==========================================

  const openCreateLedgerModal = () => {
    if (!canWrite) return;
    setEditingLedger(null);
    setLedgerForm({
      txDate: new Date().toISOString().slice(0, 10),
      txType: 'keluar',
      category: 'operasional_lain',
      description: '',
      amountIdr: 0,
    });
    setShowLedgerModal(true);
  };

  const openEditLedgerModal = (row: LedgerResponse) => {
    if (!canWrite) return;
    setEditingLedger(row);
    setLedgerForm({
      txDate: row.txDate,
      txType: row.txType,
      category: row.category,
      description: row.description,
      amountIdr: Number(row.amountIdr),
    });
    setShowLedgerModal(true);
  };

  const handleSaveLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setGlobalError(null);
    try {
      if (editingLedger) {
        await financeService.updateLedger(editingLedger.txId, ledgerForm);
        showSuccess('Transaksi buku kas berhasil diperbarui');
      } else {
        await financeService.createLedger(ledgerForm);
        showSuccess('Transaksi buku kas berhasil dicatat');
      }
      setShowLedgerModal(false);
      await fetchLedger();
      await fetchSummary();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi kas');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLedger = async (row: LedgerResponse) => {
    if (!canWrite) return;
    if (!window.confirm(`Hapus transaksi kas "${row.description}" (${row.txId})?`)) return;
    try {
      await financeService.deleteLedger(row.txId);
      showSuccess('Transaksi buku kas berhasil dihapus');
      await fetchLedger();
      await fetchSummary();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal menghapus transaksi kas');
    }
  };

  // ==========================================
  // PAYMENT HANDLERS
  // ==========================================

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setGlobalError(null);
    try {
      const payload: CreatePaymentPayload = {
        ...paymentForm,
        registrationId: paymentForm.registrationId.trim(),
        description: paymentForm.description?.trim() || undefined,
      };
      await financeService.createPayment(payload);
      showSuccess('Pembayaran siswa tercatat dan otomatis masuk buku kas');
      setShowPaymentModal(false);
      setPaymentForm({
        registrationId: '',
        paidDate: new Date().toISOString().slice(0, 10),
        amountIdr: 0,
        method: 'transfer',
        paymentKind: 'dp',
        description: '',
      });
      await fetchPayments();
      await fetchSummary();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal mencatat pembayaran');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewPaymentDetail = async (paymentId: string) => {
    try {
      const detail = await financeService.getPaymentById(paymentId);
      setSelectedPaymentDetail(detail);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal memuat detail pembayaran');
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!canWrite) return;
    if (
      !window.confirm(
        `Hapus pembayaran ${paymentId}? Entri buku kas yang terhubung juga akan otomatis dihapus.`
      )
    ) {
      return;
    }
    try {
      await financeService.deletePayment(paymentId);
      showSuccess('Pembayaran dan entri kas terkait berhasil dihapus');
      await fetchPayments();
      await fetchSummary();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal menghapus pembayaran');
    }
  };

  // ==========================================
  // REFUND HANDLERS
  // ==========================================

  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setGlobalError(null);
    try {
      await financeService.createRefund({
        ...refundForm,
        registrationId: refundForm.registrationId.trim(),
        reason: refundForm.reason.trim(),
        notes: refundForm.notes?.trim() || undefined,
      });
      showSuccess('Pengajuan refund berhasil dicatat');
      setShowRefundModal(false);
      setRefundForm({
        registrationId: '',
        requestDate: new Date().toISOString().slice(0, 10),
        reason: '',
        notes: '',
      });
      await fetchRefunds();
      await fetchSummary();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal mengajukan refund');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRefundEligibility = async (item: RefundResponse) => {
    if (!canWrite) return;
    try {
      await financeService.updateRefund(item.refundId, {
        isEligible: !item.isEligible,
      });
      showSuccess(`Status kelayakan refund ${item.refundId} diperbarui`);
      await fetchRefunds();
      await fetchSummary();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal memperbarui status refund');
    }
  };

  // ==========================================
  // EXPORT & PRINT
  // ==========================================

  const handleExportCsv = async (exportType: 'ledger' | 'payments') => {
    setExportingCsv(true);
    try {
      await financeService.downloadCsv({
        month: selectedMonth || undefined,
        exportType,
      });
      showSuccess(
        `File CSV ${exportType === 'ledger' ? 'buku kas' : 'pembayaran'} berhasil diunduh`
      );
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal mengekspor CSV');
    } finally {
      setExportingCsv(false);
    }
  };

  const handlePrintReport = async () => {
    setPrintingReport(true);
    try {
      const report = await financeService.getPrintReport({
        month: selectedMonth || undefined,
      });

      const printWindow = window.open('', '_blank', 'width=960,height=720');
      if (!printWindow) {
        throw new Error('Popup diblokir browser. Izinkan popup untuk mencetak laporan.');
      }

      const rowsHtml = report.transactions
        .map(
          (tx) => `
          <tr>
            <td>${tx.txId}</td>
            <td>${tx.txDate}</td>
            <td>${TRANSACTION_TYPE_LABELS[tx.txType]}</td>
            <td>${LEDGER_CATEGORY_LABELS[tx.category]}</td>
            <td>${tx.description}</td>
            <td style="text-align:right">${formatRupiah(tx.amountIdr)}</td>
          </tr>`
        )
        .join('');

      printWindow.document.write(`
        <html>
          <head>
            <title>${report.title}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 28px; color: #111827; font-size: 12px; }
              h1 { margin: 0 0 4px; font-size: 18px; }
              .muted { color: #6b7280; margin-bottom: 16px; }
              .cards { display: flex; gap: 16px; margin-bottom: 20px; }
              .card { border: 1px solid #d1d5db; padding: 10px 14px; border-radius: 6px; flex: 1; }
              table { width: 100%; border-collapse: collapse; margin-top: 12px; }
              th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; }
              th { background: #f3f4f6; }
              .sign { display: flex; justify-content: space-between; margin-top: 48px; padding: 0 40px; }
              .sign div { text-align: center; }
              .sign-space { height: 64px; }
            </style>
          </head>
          <body>
            <h1>${report.title}</h1>
            <div class="muted">${report.institution.name} — ${report.institution.address}<br/>Periode: ${report.period.month || 'Semua Periode'} | Dicetak oleh: ${report.generatedBy.email}</div>
            <div class="cards">
              <div class="card"><strong>Total Pemasukan</strong><br/>${formatRupiah(report.summary.totalIncomeIdr)}</div>
              <div class="card"><strong>Total Pengeluaran</strong><br/>${formatRupiah(report.summary.totalExpenseIdr)}</div>
              <div className="card"><strong>Arus Kas Bersih</strong><br/>${formatRupiah(report.summary.netCashflowIdr)}</div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Tanggal</th>
                  <th>Tipe</th>
                  <th>Kategori</th>
                  <th>Keterangan</th>
                  <th style="text-align:right">Nominal</th>
                </tr>
              </thead>
              <tbody>${rowsHtml || '<tr><td colspan="6" style="text-align:center">Tidak ada transaksi</td></tr>'}</tbody>
            </table>
            <div class="sign">
              <div><p>${report.signatureBlock.preparedByLabel}</p><div class="sign-space"></div><p>( __________________ )</p></div>
              <div><p>${report.signatureBlock.approvedByLabel}</p><div class="sign-space"></div><p>( __________________ )</p></div>
            </div>
            <script>window.onload = () => { window.print(); };</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Gagal menyiapkan cetak laporan');
    } finally {
      setPrintingReport(false);
    }
  };

  const netCashflowNumber = useMemo(
    () => Number(summary?.totals.netCashflowIdr ?? 0),
    [summary]
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header & Navigasi Bagian */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Keuangan & Buku Kas
            </h1>
            {isOwner && (
              <span className="rounded-full border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Mode Pantauan
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Pembayaran siswa, arus kas operasional, pengajuan refund, dan laporan bulanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setLedgerPage(1);
              setPaymentPage(1);
            }}
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          {selectedMonth && (
            <button
              type="button"
              onClick={() => setSelectedMonth('')}
              className="rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/50"
            >
              Semua Periode
            </button>
          )}
          <button
            type="button"
            disabled={exportingCsv}
            onClick={() =>
              void handleExportCsv(activeTab === 'payments' ? 'payments' : 'ledger')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={printingReport}
            onClick={() => void handlePrintReport()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            <Printer className="h-4 w-4" />
            Cetak Laporan
          </button>
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50"
          >
            <RefreshCw className="h-4 w-4" />
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Pemasukan</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
            {loadingSummary ? '...' : formatRupiah(summary?.totals.totalIncomeIdr)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {summary?.payments.totalPaymentsCount ?? 0} pembayaran siswa
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Pengeluaran</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-rose-700">
            {loadingSummary ? '...' : formatRupiah(summary?.totals.totalExpenseIdr)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">Operasional & gaji pengajar</div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Arus Kas Bersih</div>
          <div
            className={`mt-1 text-2xl font-bold tabular-nums ${
              netCashflowNumber >= 0 ? 'text-foreground' : 'text-rose-700'
            }`}
          >
            {loadingSummary ? '...' : formatRupiah(summary?.totals.netCashflowIdr)}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {summary?.totals.transactionCount ?? 0} entri buku kas
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Pengajuan Refund</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {loadingSummary ? '...' : summary?.refundStats.totalRequests ?? 0}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Layak: {summary?.refundStats.eligibleCount ?? 0} · Tidak layak:{' '}
            {summary?.refundStats.ineligibleCount ?? 0}
          </div>
        </div>
      </div>

      {/* Navigasi Tab Bagian */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'overview', label: 'Ringkasan Kategori' },
          { id: 'ledger', label: 'Buku Kas' },
          { id: 'payments', label: 'Pembayaran Siswa' },
          { id: 'refunds', label: 'Pengajuan Refund' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as FinanceTab)}
            className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border bg-background text-foreground hover:bg-muted/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {toastMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {globalError && (
        <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
          <span>{globalError}</span>
          <button type="button" onClick={() => setGlobalError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* BAGIAN 1: RINGKASAN KATEGORI */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs lg:col-span-2">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">Kategori</th>
                  <th className="p-3 text-right">Pemasukan</th>
                  <th className="p-3 text-right">Pengeluaran</th>
                  <th className="p-3 text-center">Transaksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {summary?.breakdownByCategory.map((item) => (
                  <tr key={item.category} className="hover:bg-muted/20">
                    <td className="p-3 font-medium text-foreground">
                      {LEDGER_CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="p-3 text-right tabular-nums text-emerald-700">
                      {formatRupiah(item.incomeIdr)}
                    </td>
                    <td className="p-3 text-right tabular-nums text-rose-700">
                      {formatRupiah(item.expenseIdr)}
                    </td>
                    <td className="p-3 text-center tabular-nums text-muted-foreground">
                      {item.transactionCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Metode Pembayaran Siswa
              </h2>
              <div className="space-y-2 text-sm">
                {(['transfer', 'qris', 'tunai'] as PaymentMethodType[]).map((method) => {
                  const stat = summary?.payments.byMethod[method];
                  return (
                    <div key={method} className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {PAYMENT_METHOD_LABELS[method]} ({stat?.count ?? 0}x)
                      </span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatRupiah(stat?.amountIdr)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4 shadow-xs">
              <h2 className="mb-3 text-sm font-semibold text-foreground">Jenis Pembayaran</h2>
              <div className="space-y-2 text-sm">
                {(['dp', 'pelunasan'] as PaymentKindType[]).map((kind) => {
                  const stat = summary?.payments.byKind[kind];
                  return (
                    <div key={kind} className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {PAYMENT_KIND_LABELS[kind]} ({stat?.count ?? 0}x)
                      </span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatRupiah(stat?.amountIdr)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BAGIAN 2: BUKU KAS */}
      {activeTab === 'ledger' && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                placeholder="Cari kode TX atau keterangan..."
                value={ledgerSearch}
                onChange={(e) => {
                  setLedgerPage(1);
                  setLedgerSearch(e.target.value);
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
              <select
                value={ledgerTxType}
                onChange={(e) => {
                  setLedgerPage(1);
                  setLedgerTxType(e.target.value as TransactionTypeValue | '');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Tipe</option>
                <option value="masuk">Pemasukan</option>
                <option value="keluar">Pengeluaran</option>
              </select>
              <select
                value={ledgerCategory}
                onChange={(e) => {
                  setLedgerPage(1);
                  setLedgerCategory(e.target.value as LedgerCategoryType | '');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Kategori</option>
                {Object.entries(LEDGER_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {canWrite && (
              <button
                type="button"
                onClick={openCreateLedgerModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Catat Transaksi Kas
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">Kode</th>
                  <th className="p-3">Tanggal</th>
                  <th className="p-3">Tipe</th>
                  <th className="p-3">Kategori</th>
                  <th className="p-3">Keterangan</th>
                  <th className="p-3 text-right">Nominal</th>
                  {canWrite && <th className="p-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingLedger ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                      Memuat data...
                    </td>
                  </tr>
                ) : !ledgerData?.transactions.length ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                      Belum ada transaksi buku kas.
                    </td>
                  </tr>
                ) : (
                  ledgerData.transactions.map((tx) => {
                    const isLinkedToPayment = tx.paymentId !== null;
                    return (
                      <tr key={tx.txId} className="hover:bg-muted/20">
                        <td className="p-3 font-mono text-xs">{tx.txId}</td>
                        <td className="p-3 text-muted-foreground">{tx.txDate}</td>
                        <td className="p-3">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              tx.txType === 'masuk'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {TRANSACTION_TYPE_LABELS[tx.txType]}
                          </span>
                        </td>
                        <td className="p-3 text-foreground">
                          {LEDGER_CATEGORY_LABELS[tx.category]}
                        </td>
                        <td className="p-3 text-foreground">
                          <div>{tx.description}</div>
                          {tx.paymentId && (
                            <div className="text-xs text-muted-foreground">
                              Ref Pembayaran: {tx.paymentId}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-right font-semibold tabular-nums text-foreground">
                          {formatRupiah(tx.amountIdr)}
                        </td>
                        {canWrite && (
                          <td className="p-3 text-right">
                            {isLinkedToPayment ? (
                              <span className="text-xs text-muted-foreground">Auto-sync</span>
                            ) : (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditLedgerModal(tx)}
                                  className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                                  title="Edit"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteLedger(tx)}
                                  className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                                  title="Hapus"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {ledgerData && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                Halaman {ledgerData.pagination.page} dari {ledgerData.pagination.totalPages} (
                {ledgerData.pagination.total} data)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={ledgerPage <= 1}
                  onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={ledgerPage >= ledgerData.pagination.totalPages}
                  onClick={() =>
                    setLedgerPage((p) => Math.min(ledgerData.pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BAGIAN 3: PEMBAYARAN SISWA */}
      {activeTab === 'payments' && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                placeholder="Cari ID bayar, registrasi, siswa..."
                value={paymentSearch}
                onChange={(e) => {
                  setPaymentPage(1);
                  setPaymentSearch(e.target.value);
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
              <select
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentPage(1);
                  setPaymentMethod(e.target.value as PaymentMethodType | '');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Metode</option>
                {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={paymentKind}
                onChange={(e) => {
                  setPaymentPage(1);
                  setPaymentKind(e.target.value as PaymentKindType | '');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Jenis</option>
                {Object.entries(PAYMENT_KIND_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {canWrite && (
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Catat Pembayaran
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID Bayar</th>
                  <th className="p-3">Registrasi / Siswa</th>
                  <th className="p-3">Tanggal</th>
                  <th className="p-3">Metode</th>
                  <th className="p-3">Jenis</th>
                  <th className="p-3 text-right">Nominal</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingPayments ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-muted-foreground">
                      Memuat data...
                    </td>
                  </tr>
                ) : !paymentsData?.payments.length ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-muted-foreground">
                      Belum ada data pembayaran.
                    </td>
                  </tr>
                ) : (
                  paymentsData.payments.map((pay) => (
                    <tr key={pay.paymentId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{pay.paymentId}</td>
                      <td className="p-3">
                        <div className="font-medium text-foreground">
                          {pay.studentName ?? pay.studentId}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Reg: {pay.registrationId}
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground">{pay.paidDate}</td>
                      <td className="p-3 text-foreground">
                        {PAYMENT_METHOD_LABELS[pay.method]}
                      </td>
                      <td className="p-3">
                        <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                          {PAYMENT_KIND_LABELS[pay.paymentKind]}
                        </span>
                      </td>
                      <td className="p-3 text-right font-semibold tabular-nums text-emerald-700">
                        {formatRupiah(pay.amountIdr)}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleViewPaymentDetail(pay.paymentId)}
                            className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                            title="Detail Tagihan"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {canWrite && (
                            <button
                              type="button"
                              onClick={() => void handleDeletePayment(pay.paymentId)}
                              className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                              title="Hapus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {paymentsData && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                Halaman {paymentsData.pagination.page} dari {paymentsData.pagination.totalPages} (
                {paymentsData.pagination.total} data)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={paymentPage <= 1}
                  onClick={() => setPaymentPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={paymentPage >= paymentsData.pagination.totalPages}
                  onClick={() =>
                    setPaymentPage((p) => Math.min(paymentsData.pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BAGIAN 4: PENGAJUAN REFUND */}
      {activeTab === 'refunds' && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                placeholder="Cari ID refund, registrasi, siswa..."
                value={refundSearch}
                onChange={(e) => {
                  setRefundPage(1);
                  setRefundSearch(e.target.value);
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
              <select
                value={refundEligibility}
                onChange={(e) => {
                  setRefundPage(1);
                  setRefundEligibility(e.target.value as '' | 'true' | 'false');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Status Kelayakan</option>
                <option value="true">Layak Dipertimbangkan</option>
                <option value="false">Tidak Layak Refund</option>
              </select>
            </div>

            {canWrite && (
              <button
                type="button"
                onClick={() => setShowRefundModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                Catat Pengajuan Refund
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID Refund</th>
                  <th className="p-3">Siswa / Registrasi</th>
                  <th className="p-3">Tanggal</th>
                  <th className="p-3">Alasan & Catatan</th>
                  <th className="p-3">Ikut Kelas</th>
                  <th className="p-3">Kelayakan</th>
                  {canWrite && <th className="p-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingRefunds ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                      Memuat data...
                    </td>
                  </tr>
                ) : !refundsData?.refunds.length ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                      Belum ada pengajuan refund.
                    </td>
                  </tr>
                ) : (
                  refundsData.refunds.map((ref) => (
                    <tr key={ref.refundId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{ref.refundId}</td>
                      <td className="p-3">
                        <div className="font-medium text-foreground">
                          {ref.studentName ?? ref.studentId}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Reg: {ref.registrationId}
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground">{ref.requestDate}</td>
                      <td className="p-3 text-foreground">
                        <div>{ref.reason}</div>
                        {ref.notes && (
                          <div className="text-xs text-muted-foreground">Catatan: {ref.notes}</div>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-xs font-medium ${
                            ref.hasAttendedClass ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {ref.hasAttendedClass ? 'Sudah Ikut' : 'Belum Ikut'}
                        </span>
                      </td>
                      <td className="p-3">
                        {ref.isEligible ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Layak
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800">
                            <XCircle className="h-3.5 w-3.5" />
                            Tidak Layak
                          </span>
                        )}
                      </td>
                      {canWrite && (
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => void handleToggleRefundEligibility(ref)}
                            className="rounded-lg border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/50"
                          >
                            Ubah Kelayakan
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {refundsData && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>
                Halaman {refundsData.pagination.page} dari {refundsData.pagination.totalPages} (
                {refundsData.pagination.total} data)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={refundPage <= 1}
                  onClick={() => setRefundPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={refundPage >= refundsData.pagination.totalPages}
                  onClick={() =>
                    setRefundPage((p) => Math.min(refundsData.pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: CREATE / EDIT LEDGER */}
      {canWrite && showLedgerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingLedger ? `Edit Transaksi ${editingLedger.txId}` : 'Catat Transaksi Kas'}
              </h3>
              <button type="button" onClick={() => setShowLedgerModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleSaveLedger} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={ledgerForm.txDate || ''}
                  onChange={(e) => setLedgerForm({ ...ledgerForm, txDate: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Tipe
                  </label>
                  <select
                    value={ledgerForm.txType}
                    onChange={(e) =>
                      setLedgerForm({
                        ...ledgerForm,
                        txType: e.target.value as TransactionTypeValue,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="masuk">Pemasukan</option>
                    <option value="keluar">Pengeluaran</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Kategori
                  </label>
                  <select
                    value={ledgerForm.category}
                    onChange={(e) =>
                      setLedgerForm({
                        ...ledgerForm,
                        category: e.target.value as LedgerCategoryType,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {Object.entries(LEDGER_CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Nominal (IDR)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={ledgerForm.amountIdr || ''}
                  onChange={(e) =>
                    setLedgerForm({ ...ledgerForm, amountIdr: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Keterangan
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pembayaran listrik studio bulan ini"
                  value={ledgerForm.description}
                  onChange={(e) =>
                    setLedgerForm({ ...ledgerForm, description: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLedgerModal(false)}
                  className="rounded-lg border bg-background px-4 py-2 text-sm text-foreground hover:bg-muted/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE PAYMENT */}
      {canWrite && showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Catat Pembayaran Siswa</h3>
              <button type="button" onClick={() => setShowPaymentModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleCreatePayment} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  ID Registrasi
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: RG0001"
                  value={paymentForm.registrationId}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, registrationId: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Tanggal Bayar
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentForm.paidDate || ''}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, paidDate: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Nominal (IDR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={paymentForm.amountIdr || ''}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, amountIdr: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Metode
                  </label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        method: e.target.value as PaymentMethodType,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Jenis Pembayaran
                  </label>
                  <select
                    value={paymentForm.paymentKind}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        paymentKind: e.target.value as PaymentKindType,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {Object.entries(PAYMENT_KIND_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Deskripsi Buku Kas (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Kosongkan untuk format otomatis"
                  value={paymentForm.description || ''}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, description: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="rounded-lg border bg-background px-4 py-2 text-sm text-foreground hover:bg-muted/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAYMENT DETAIL */}
      {selectedPaymentDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                Detail Pembayaran {selectedPaymentDetail.paymentId}
              </h3>
              <button type="button" onClick={() => setSelectedPaymentDetail(null)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Siswa</span>
                <span className="font-medium text-foreground">
                  {selectedPaymentDetail.studentName || selectedPaymentDetail.studentId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID Registrasi</span>
                <span className="font-mono text-foreground">
                  {selectedPaymentDetail.registrationId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Entri Buku Kas</span>
                <span className="font-mono text-foreground">
                  {selectedPaymentDetail.ledgerTxId || '-'}
                </span>
              </div>
              <hr className="my-2 border-border" />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Biaya Program</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatRupiah(selectedPaymentDetail.registrationTotalPriceIdr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Sudah Dibayar</span>
                <span className="font-semibold tabular-nums text-emerald-700">
                  {formatRupiah(selectedPaymentDetail.totalPaidForRegistrationIdr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sisa Tagihan</span>
                <span className="font-bold tabular-nums text-rose-700">
                  {formatRupiah(selectedPaymentDetail.remainingBalanceIdr)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE REFUND */}
      {canWrite && showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Catat Pengajuan Refund</h3>
              <button type="button" onClick={() => setShowRefundModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={handleCreateRefund} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  ID Registrasi
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: RG0001"
                  value={refundForm.registrationId}
                  onChange={(e) =>
                    setRefundForm({ ...refundForm, registrationId: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Tanggal Pengajuan
                </label>
                <input
                  type="date"
                  required
                  value={refundForm.requestDate || ''}
                  onChange={(e) =>
                    setRefundForm({ ...refundForm, requestDate: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Alasan Pengajuan
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Tuliskan alasan siswa mengajukan pembatalan / refund..."
                  value={refundForm.reason}
                  onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Kosongkan untuk catatan otomatis berdasarkan kehadiran kelas"
                  value={refundForm.notes || ''}
                  onChange={(e) => setRefundForm({ ...refundForm, notes: e.target.value })}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(false)}
                  className="rounded-lg border bg-background px-4 py-2 text-sm text-foreground hover:bg-muted/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancePage;