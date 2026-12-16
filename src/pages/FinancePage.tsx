import React, { useMemo, useState } from 'react';
import { format, subDays, subMonths } from 'date-fns';
import { id as indonesianLocale } from 'date-fns/locale';
import {
  CalendarIcon,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { toast } from 'sonner';

import {
  LedgerFormDialog,
  PaymentDetailDialog,
  PaymentFormDialog,
  RefundFormDialog,
} from '@/components/finance/FinanceDialogs';
import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, TableSkeletonRows, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/context/AuthContext';
import {
  useFinanceLedgerQuery,
  useFinanceMutations,
  useFinancePaymentDetailQuery,
  useFinancePaymentsQuery,
  useFinanceRefundsQuery,
  useFinanceSummaryQuery,
} from '@/hooks/queries/useFinanceQueries';
import logoHaoxing from '@/assets/logo-haoxing.png';
import { buildPrintReportHtml } from '@/lib/finance/buildPrintReportHtml';
import { getErrorMessage } from '@/lib/api/apiError';
import type { LedgerFormValues, PaymentFormValues, RefundFormValues } from '@/schemas/finance.schema';
import { financeService } from '@/services/finance/finance.service';
import {
  LEDGER_CATEGORY_LABELS,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  TRANSACTION_TYPE_LABELS,
  type LedgerCategoryType,
  type LedgerResponse,
  type PaymentKindType,
  type PaymentMethodType,
  type PaymentResponse,
  type RefundResponse,
  type TransactionTypeValue,
} from '@/types/finance.types';

type FinanceTab = 'overview' | 'ledger' | 'payments' | 'refunds';
type PeriodPreset = 'all' | 'today' | '7d' | '1m' | 'custom';

const PERIOD_PRESET_LABELS: Record<PeriodPreset, string> = {
  all: 'Semua Periode',
  today: 'Hari Ini',
  '7d': '7 Hari Terakhir',
  '1m': '1 Bulan Terakhir',
  custom: 'Custom Tanggal',
};

function formatRupiah(value: string | number | null | undefined): string {
  const numeric = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(numeric)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

export const FinancePage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();
  const [activeTab, setActiveTab] = useState<FinanceTab>('overview');
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTxType, setLedgerTxType] = useState<TransactionTypeValue | ''>('');
  const [ledgerCategory, setLedgerCategory] = useState<LedgerCategoryType | ''>('');
  const [ledgerPage, setLedgerPage] = useState(1);

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType | ''>('');
  const [paymentKind, setPaymentKind] = useState<PaymentKindType | ''>('');
  const [paymentPage, setPaymentPage] = useState(1);

  const [refundSearch, setRefundSearch] = useState('');
  const [refundEligibility, setRefundEligibility] = useState<'' | 'true' | 'false'>('');
  const [refundPage, setRefundPage] = useState(1);

  const [ledgerDialogOpen, setLedgerDialogOpen] = useState(false);
  const [editingLedger, setEditingLedger] = useState<LedgerResponse | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [detailPaymentId, setDetailPaymentId] = useState<string | null>(null);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | {
        kind: 'ledger';
        item: LedgerResponse;
      }
    | {
        kind: 'payment';
        item: PaymentResponse;
      }
    | null
  >(null);

  const [exportingCsv, setExportingCsv] = useState(false);
  const [printingReport, setPrintingReport] = useState(false);

  const periodRange = useMemo(() => {
    const today = new Date();
    if (periodPreset === 'today') {
      const formattedToday = format(today, 'yyyy-MM-dd');
      return { startDate: formattedToday, endDate: formattedToday };
    }
    if (periodPreset === '7d') {
      return {
        startDate: format(subDays(today, 6), 'yyyy-MM-dd'),
        endDate: format(today, 'yyyy-MM-dd'),
      };
    }
    if (periodPreset === '1m') {
      return {
        startDate: format(subMonths(today, 1), 'yyyy-MM-dd'),
        endDate: format(today, 'yyyy-MM-dd'),
      };
    }
    if (periodPreset === 'custom' && customDateRange?.from) {
      return {
        startDate: format(customDateRange.from, 'yyyy-MM-dd'),
        endDate: format(customDateRange.to ?? customDateRange.from, 'yyyy-MM-dd'),
      };
    }
    return { startDate: undefined, endDate: undefined };
  }, [periodPreset, customDateRange]);

  const handlePeriodPresetChange = (nextPreset: PeriodPreset) => {
    setPeriodPreset(nextPreset);
    setLedgerPage(1);
    setPaymentPage(1);
    setRefundPage(1);
    if (nextPreset === 'custom') {
      setCalendarOpen(true);
    }
  };

  const summaryParams = useMemo(
    () =>
      periodRange.startDate && periodRange.endDate
        ? {
            startDate: periodRange.startDate,
            endDate: periodRange.endDate,
          }
        : {},
    [periodRange],
  );
  const ledgerParams = useMemo(
    () => ({
      search: ledgerSearch.trim() || undefined,
      txType: ledgerTxType || undefined,
      category: ledgerCategory || undefined,
      startDate: periodRange.startDate,
      endDate: periodRange.endDate,
      page: ledgerPage,
      limit: 20,
    }),
    [ledgerSearch, ledgerTxType, ledgerCategory, periodRange, ledgerPage],
  );
  const paymentParams = useMemo(
    () => ({
      search: paymentSearch.trim() || undefined,
      method: paymentMethod || undefined,
      paymentKind: paymentKind || undefined,
      startDate: periodRange.startDate,
      endDate: periodRange.endDate,
      page: paymentPage,
      limit: 20,
    }),
    [paymentSearch, paymentMethod, paymentKind, periodRange, paymentPage],
  );
  const refundParams = useMemo(
    () => ({
      search: refundSearch.trim() || undefined,
      isEligible: refundEligibility || undefined,
      startDate: periodRange.startDate,
      endDate: periodRange.endDate,
      page: refundPage,
      limit: 20,
    }),
    [refundSearch, refundEligibility, periodRange, refundPage],
  );

  const summaryQuery = useFinanceSummaryQuery(summaryParams);
  const ledgerQuery = useFinanceLedgerQuery(ledgerParams, activeTab === 'ledger');
  const paymentsQuery = useFinancePaymentsQuery(paymentParams, activeTab === 'payments');
  const refundsQuery = useFinanceRefundsQuery(refundParams, activeTab === 'refunds');
  const paymentDetailQuery = useFinancePaymentDetailQuery(detailPaymentId);
  const mutations = useFinanceMutations();

  const summary = summaryQuery.data;
  const netCashflowNumber = useMemo(() => Number(summary?.totals.netCashflowIdr ?? 0), [summary]);

  const handleExportCsv = async (exportType: 'ledger' | 'payments') => {
    setExportingCsv(true);
    try {
      await financeService.downloadCsv({
        exportType,
        startDate: periodRange.startDate,
        endDate: periodRange.endDate,
      });
      toast.success('File CSV berhasil diunduh.');
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Gagal mengekspor laporan CSV.'));
    } finally {
      setExportingCsv(false);
    }
  };

  const handlePrintReport = async () => {
    setPrintingReport(true);
    try {
      const report = await financeService.getPrintReport({
        startDate: periodRange.startDate,
        endDate: periodRange.endDate,
      });
      const printWindow = window.open('', '_blank', 'width=960,height=760');
      if (!printWindow) {
        toast.error('Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan.');
        return;
      }
      const logoUrl = new URL(logoHaoxing, window.location.origin).href;
      printWindow.document.open();
      printWindow.document.write(buildPrintReportHtml(report, logoUrl));
      printWindow.document.close();
      window.setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 250);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Gagal menyiapkan laporan cetak.'));
    } finally {
      setPrintingReport(false);
    }
  };

  const handleLedgerSubmit = async (values: LedgerFormValues) => {
    if (editingLedger) {
      await mutations.updateLedger.mutateAsync({
        id: editingLedger.txId,
        payload: {
          txDate: values.txDate || undefined,
          txType: values.txType,
          category: values.category,
          description: values.description,
          amountIdr: values.amountIdr,
        },
      });
    } else {
      await mutations.createLedger.mutateAsync({
        txDate: values.txDate || undefined,
        txType: values.txType,
        category: values.category,
        description: values.description,
        amountIdr: values.amountIdr,
      });
    }
    setLedgerDialogOpen(false);
    setEditingLedger(null);
  };

  const handlePaymentSubmit = async (values: PaymentFormValues) => {
    await mutations.createPayment.mutateAsync({
      registrationId: values.registrationId,
      studentId: values.studentId || undefined,
      amountIdr: values.amountIdr,
      method: values.method,
      paymentKind: values.paymentKind,
      paidDate: values.paidDate || undefined,
      description: values.description || undefined,
    });
    setPaymentDialogOpen(false);
  };

  const handleRefundSubmit = async (values: RefundFormValues) => {
    await mutations.createRefund.mutateAsync({
      registrationId: values.registrationId,
      studentId: values.studentId || undefined,
      requestDate: values.requestDate || undefined,
      reason: values.reason,
      hasAttendedClass: values.hasAttendedClass,
      notes: values.notes || undefined,
    });
    setRefundDialogOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'ledger') {
      await mutations.deleteLedger.mutateAsync(deleteTarget.item.txId);
    } else {
      await mutations.deletePayment.mutateAsync(deleteTarget.item.paymentId);
    }
    setDeleteTarget(null);
  };

  const ledgerColumns = useMemo<DataTableColumn<LedgerResponse>[]>(
    () => [
      {
        key: 'txId',
        header: 'Kode',
        skeletonWidthClass: 'w-20',
        render: (tx) => <span className="text-muted-foreground font-mono text-xs">{tx.txId}</span>,
      },
      {
        key: 'txDate',
        header: 'Tanggal',
        skeletonWidthClass: 'w-24',
        render: (tx) => <span className="text-muted-foreground font-mono text-xs">{tx.txDate}</span>,
      },
      {
        key: 'txType',
        header: 'Tipe',
        skeletonWidthClass: 'w-24',
        render: (tx) => (
          <StatusBadge tone={tx.txType === 'masuk' ? 'success' : 'danger'}>
            {TRANSACTION_TYPE_LABELS[tx.txType]}
          </StatusBadge>
        ),
      },
      {
        key: 'category',
        header: 'Kategori',
        skeletonWidthClass: 'w-28',
        render: (tx) => <span className="text-foreground">{LEDGER_CATEGORY_LABELS[tx.category]}</span>,
      },
      {
        key: 'description',
        header: 'Keterangan',
        skeletonWidthClass: 'w-44',
        render: (tx) => (
          <div>
            <div className="text-foreground">{tx.description}</div>
            {tx.paymentId && (
              <div className="text-muted-foreground font-mono text-[11px]">Ref Pembayaran: {tx.paymentId}</div>
            )}
          </div>
        ),
      },
      {
        key: 'amount',
        header: 'Nominal',
        align: 'right',
        skeletonWidthClass: 'w-24',
        render: (tx) => (
          <span className="font-heading text-foreground font-medium tabular-nums">{formatRupiah(tx.amountIdr)}</span>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-20',
              render: (tx: LedgerResponse) =>
                tx.paymentId !== null ? (
                  <span className="text-muted-foreground font-mono text-xs">Auto-sync</span>
                ) : (
                  <div className="inline-flex gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-8 rounded-none"
                      onClick={() => {
                        setEditingLedger(tx);
                        setLedgerDialogOpen(true);
                      }}
                      title="Edit"
                      aria-label="Edit"
                    >
                      <Edit3 className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive size-8 rounded-none"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'ledger',
                          item: tx,
                        })
                      }
                      title="Hapus"
                      aria-label="Hapus"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ),
            },
          ]
        : []),
    ],
    [canWrite],
  );

  const paymentColumns = useMemo<DataTableColumn<PaymentResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID Bayar',
        skeletonWidthClass: 'w-20',
        render: (pay) => <span className="text-muted-foreground font-mono text-xs">{pay.paymentId}</span>,
      },
      {
        key: 'student',
        header: 'Registrasi / Siswa',
        skeletonWidthClass: 'w-36',
        render: (pay) => (
          <div>
            <div className="text-foreground font-medium">{pay.studentName ?? pay.studentId}</div>
            <div className="text-muted-foreground font-mono text-[11px]">Reg: {pay.registrationId}</div>
          </div>
        ),
      },
      {
        key: 'date',
        header: 'Tanggal',
        skeletonWidthClass: 'w-24',
        render: (pay) => <span className="text-muted-foreground font-mono text-xs">{pay.paidDate}</span>,
      },
      {
        key: 'method',
        header: 'Metode',
        skeletonWidthClass: 'w-24',
        render: (pay) => <span className="text-foreground">{PAYMENT_METHOD_LABELS[pay.method]}</span>,
      },
      {
        key: 'kind',
        header: 'Jenis',
        skeletonWidthClass: 'w-20',
        render: (pay) => (
          <StatusBadge tone={pay.paymentKind === 'pelunasan' ? 'success' : 'info'} dot={false}>
            {PAYMENT_KIND_LABELS[pay.paymentKind]}
          </StatusBadge>
        ),
      },
      {
        key: 'amount',
        header: 'Nominal',
        align: 'right',
        skeletonWidthClass: 'w-24',
        render: (pay) => (
          <span className="font-heading font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatRupiah(pay.amountIdr)}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        skeletonWidthClass: 'w-20',
        render: (pay) => (
          <div className="inline-flex gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 rounded-none"
              onClick={() => setDetailPaymentId(pay.paymentId)}
              title="Detail Tagihan"
              aria-label="Detail Tagihan"
            >
              <Eye className="size-3.5" />
            </Button>
            {canWrite && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive size-8 rounded-none"
                onClick={() =>
                  setDeleteTarget({
                    kind: 'payment',
                    item: pay,
                  })
                }
                title="Hapus"
                aria-label="Hapus"
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [canWrite],
  );

  const refundColumns = useMemo<DataTableColumn<RefundResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID Refund',
        skeletonWidthClass: 'w-20',
        render: (ref) => <span className="text-muted-foreground font-mono text-xs">{ref.refundId}</span>,
      },
      {
        key: 'student',
        header: 'Siswa / Registrasi',
        skeletonWidthClass: 'w-36',
        render: (ref) => (
          <div>
            <div className="text-foreground font-medium">{ref.studentName ?? ref.studentId}</div>
            <div className="text-muted-foreground font-mono text-[11px]">Reg: {ref.registrationId}</div>
          </div>
        ),
      },
      {
        key: 'date',
        header: 'Tanggal',
        skeletonWidthClass: 'w-24',
        render: (ref) => <span className="text-muted-foreground font-mono text-xs">{ref.requestDate}</span>,
      },
      {
        key: 'reason',
        header: 'Alasan & Catatan',
        skeletonWidthClass: 'w-44',
        render: (ref) => (
          <div>
            <div className="text-foreground">{ref.reason}</div>
            {ref.notes && <div className="text-muted-foreground text-xs">Catatan: {ref.notes}</div>}
          </div>
        ),
      },
      {
        key: 'attended',
        header: 'Ikut Kelas',
        skeletonWidthClass: 'w-24',
        render: (ref) => (
          <StatusBadge tone={ref.hasAttendedClass ? 'warning' : 'success'}>
            {ref.hasAttendedClass ? 'Sudah Ikut' : 'Belum Ikut'}
          </StatusBadge>
        ),
      },
      {
        key: 'eligible',
        header: 'Kelayakan',
        skeletonWidthClass: 'w-24',
        render: (ref) => (
          <StatusBadge tone={ref.isEligible ? 'success' : 'danger'} dot={false}>
            {ref.isEligible ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
            {ref.isEligible ? 'Layak' : 'Tidak Layak'}
          </StatusBadge>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-28',
              render: (ref: RefundResponse) => (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-none px-2.5 text-xs"
                  disabled={mutations.updateRefund.isPending}
                  onClick={() =>
                    void mutations.updateRefund.mutateAsync({
                      id: ref.refundId,
                      payload: {
                        isEligible: !ref.isEligible,
                      },
                    })
                  }
                >
                  Ubah Kelayakan
                </Button>
              ),
            },
          ]
        : []),
    ],
    [canWrite, mutations.updateRefund],
  );

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Operasional"
        title="Keuangan & Buku Kas"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description="Pembayaran siswa, arus kas operasional, pengajuan refund, dan laporan bulanan."
        stats={[
          {
            label: 'Total Pemasukan',
            value: formatRupiah(summary?.totals.totalIncomeIdr),
            tone: 'success',
            isLoading: summaryQuery.isLoading,
          },
          {
            label: 'Total Pengeluaran',
            value: formatRupiah(summary?.totals.totalExpenseIdr),
            tone: 'danger',
            isLoading: summaryQuery.isLoading,
          },
          {
            label: 'Arus Kas Bersih',
            value: formatRupiah(summary?.totals.netCashflowIdr),
            tone: netCashflowNumber >= 0 ? 'default' : 'danger',
            isLoading: summaryQuery.isLoading,
          },
          {
            label: 'Pengajuan Refund',
            value: summary?.refundStats.totalRequests ?? 0,
            isLoading: summaryQuery.isLoading,
          },
        ]}
        actions={
          <>
            <Select value={periodPreset} onValueChange={(value) => handlePeriodPresetChange(value as PeriodPreset)}>
              <SelectTrigger className="w-[175px] rounded-none" aria-label="Filter periode">
                <SelectValue placeholder="Pilih periode" />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                {(Object.entries(PERIOD_PRESET_LABELS) as [PeriodPreset, string][]).map(([presetKey, presetLabel]) => (
                  <SelectItem key={presetKey} value={presetKey} className="rounded-none">
                    {presetLabel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {periodPreset === 'custom' && (
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 justify-start rounded-none px-3 text-left font-normal"
                  >
                    <CalendarIcon className="size-4" />
                    {customDateRange?.from ? (
                      customDateRange.to ? (
                        <span>
                          {format(customDateRange.from, 'dd MMM yyyy', { locale: indonesianLocale })} -{' '}
                          {format(customDateRange.to, 'dd MMM yyyy', { locale: indonesianLocale })}
                        </span>
                      ) : (
                        <span>{format(customDateRange.from, 'dd MMM yyyy', { locale: indonesianLocale })}</span>
                      )
                    ) : (
                      <span className="text-muted-foreground">Pilih rentang tanggal</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto rounded-none p-0" align="end">
                  <Calendar
                    mode="range"
                    defaultMonth={customDateRange?.from}
                    selected={customDateRange}
                    onSelect={(range) => {
                      setCustomDateRange(range);
                      setLedgerPage(1);
                      setPaymentPage(1);
                      setRefundPage(1);
                    }}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-none px-3"
              disabled={exportingCsv}
              onClick={() => void handleExportCsv(activeTab === 'payments' ? 'payments' : 'ledger')}
            >
              <Download className="size-4" />
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 rounded-none px-3.5"
              disabled={printingReport}
              onClick={() => void handlePrintReport()}
            >
              <Printer className="size-4" />
              Cetak Laporan
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-none px-3"
              onClick={() => {
                void summaryQuery.refetch();
                void ledgerQuery.refetch();
                void paymentsQuery.refetch();
                void refundsQuery.refetch();
              }}
            >
              <RefreshCw className={summaryQuery.isFetching ? 'size-4 animate-spin' : 'size-4'} />
              Muat Ulang
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'overview',
            label: 'Ringkasan Kategori',
          },
          {
            id: 'ledger',
            label: 'Buku Kas',
          },
          {
            id: 'payments',
            label: 'Pembayaran Siswa',
          },
          {
            id: 'refunds',
            label: 'Pengajuan Refund',
          },
        ].map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            variant={activeTab === tab.id ? 'default' : 'outline'}
            className="h-9 rounded-none px-3.5"
            onClick={() => setActiveTab(tab.id as FinanceTab)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="gap-0 overflow-hidden rounded-none py-0 shadow-none lg:col-span-2">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="px-4 font-mono text-xs font-normal">Kategori</TableHead>
                  <TableHead className="px-4 text-right font-mono text-xs font-normal">Pemasukan</TableHead>
                  <TableHead className="px-4 text-right font-mono text-xs font-normal">Pengeluaran</TableHead>
                  <TableHead className="px-4 text-center font-mono text-xs font-normal">Transaksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaryQuery.isLoading ? (
                  <TableSkeletonRows columns={4} rows={6} />
                ) : summaryQuery.isError ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={4} className="px-4 py-10 text-center">
                      <p className="text-muted-foreground mb-3 text-sm">
                        {getErrorMessage(summaryQuery.error, 'Gagal memuat ringkasan keuangan.')}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        onClick={() => void summaryQuery.refetch()}
                      >
                        <RefreshCw className="size-3.5" />
                        Coba lagi
                      </Button>
                    </TableCell>
                  </TableRow>
                ) : (
                  summary?.breakdownByCategory.map((item) => (
                    <TableRow key={item.category} className="hover:bg-muted/30">
                      <TableCell className="px-4 py-3 font-medium">{LEDGER_CATEGORY_LABELS[item.category]}</TableCell>
                      <TableCell className="px-4 py-3 text-right font-mono text-xs text-emerald-700 tabular-nums dark:text-emerald-400">
                        {formatRupiah(item.incomeIdr)}
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right font-mono text-xs text-rose-700 tabular-nums dark:text-rose-400">
                        {formatRupiah(item.expenseIdr)}
                      </TableCell>
                      <TableCell className="text-muted-foreground px-4 py-3 text-center font-mono text-xs tabular-nums">
                        {item.transactionCount}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>

          <div className="space-y-4">
            <Card className="rounded-none shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-base font-medium">Metode Pembayaran Siswa</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {(['transfer', 'qris', 'tunai'] as PaymentMethodType[]).map((method) => {
                  const stat = summary?.payments.byMethod[method];
                  return (
                    <div key={method} className="flex items-center justify-between">
                      {summaryQuery.isLoading ? (
                        <>
                          <Skeleton className="h-4 w-28 rounded-none" />
                          <Skeleton className="h-4 w-24 rounded-none" />
                        </>
                      ) : (
                        <>
                          <span className="text-muted-foreground">
                            {PAYMENT_METHOD_LABELS[method]} ({stat?.count ?? 0}
                            x)
                          </span>
                          <span className="text-foreground font-mono font-medium tabular-nums">
                            {formatRupiah(stat?.amountIdr)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="rounded-none shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-base font-medium">Jenis Pembayaran</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {(['dp', 'pelunasan'] as PaymentKindType[]).map((kind) => {
                  const stat = summary?.payments.byKind[kind];
                  return (
                    <div key={kind} className="flex items-center justify-between">
                      {summaryQuery.isLoading ? (
                        <>
                          <Skeleton className="h-4 w-28 rounded-none" />
                          <Skeleton className="h-4 w-24 rounded-none" />
                        </>
                      ) : (
                        <>
                          <span className="text-muted-foreground">
                            {PAYMENT_KIND_LABELS[kind]} ({stat?.count ?? 0}
                            x)
                          </span>
                          <span className="text-foreground font-mono font-medium tabular-nums">
                            {formatRupiah(stat?.amountIdr)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <DataTable
          columns={ledgerColumns}
          data={ledgerQuery.data?.transactions ?? []}
          getRowKey={(tx) => tx.txId}
          isLoading={ledgerQuery.isLoading}
          isFetching={ledgerQuery.isFetching}
          isError={ledgerQuery.isError}
          errorMessage={ledgerQuery.isError ? getErrorMessage(ledgerQuery.error, 'Gagal memuat buku kas.') : null}
          onRetry={() => void ledgerQuery.refetch()}
          emptyMessage="Belum ada transaksi buku kas."
          toolbar={
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  placeholder="Cari kode TX atau keterangan..."
                  value={ledgerSearch}
                  onChange={(e) => {
                    setLedgerPage(1);
                    setLedgerSearch(e.target.value);
                  }}
                  className="bg-background text-foreground h-9 rounded-none border px-3 text-sm"
                />
                <Select
                  value={ledgerTxType || '__all__'}
                  onValueChange={(value) => {
                    setLedgerPage(1);
                    setLedgerTxType(value === '__all__' ? '' : (value as TransactionTypeValue));
                  }}
                >
                  <SelectTrigger className="w-[150px] rounded-none">
                    <SelectValue placeholder="Semua Tipe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Tipe</SelectItem>
                    <SelectItem value="masuk">Pemasukan</SelectItem>
                    <SelectItem value="keluar">Pengeluaran</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={ledgerCategory || '__all__'}
                  onValueChange={(value) => {
                    setLedgerPage(1);
                    setLedgerCategory(value === '__all__' ? '' : (value as LedgerCategoryType));
                  }}
                >
                  <SelectTrigger className="w-[180px] rounded-none">
                    <SelectValue placeholder="Semua Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Kategori</SelectItem>
                    {Object.entries(LEDGER_CATEGORY_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {canWrite && (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-none px-4"
                  onClick={() => {
                    setEditingLedger(null);
                    setLedgerDialogOpen(true);
                  }}
                >
                  <Plus className="size-4" />
                  Catat Transaksi Kas
                </Button>
              )}
            </div>
          }
          footer={
            ledgerQuery.data ? (
              <Pagination
                page={ledgerQuery.data.pagination.page}
                totalPages={ledgerQuery.data.pagination.totalPages}
                totalItems={ledgerQuery.data.pagination.total}
                itemLabel="transaksi"
                onPageChange={setLedgerPage}
                disabled={ledgerQuery.isLoading}
              />
            ) : undefined
          }
        />
      )}

      {activeTab === 'payments' && (
        <DataTable
          columns={paymentColumns}
          data={paymentsQuery.data?.payments ?? []}
          getRowKey={(pay) => pay.paymentId}
          isLoading={paymentsQuery.isLoading}
          isFetching={paymentsQuery.isFetching}
          isError={paymentsQuery.isError}
          errorMessage={
            paymentsQuery.isError ? getErrorMessage(paymentsQuery.error, 'Gagal memuat data pembayaran.') : null
          }
          onRetry={() => void paymentsQuery.refetch()}
          emptyMessage="Belum ada data pembayaran."
          toolbar={
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  placeholder="Cari ID bayar, registrasi, siswa..."
                  value={paymentSearch}
                  onChange={(e) => {
                    setPaymentPage(1);
                    setPaymentSearch(e.target.value);
                  }}
                  className="bg-background text-foreground h-9 rounded-none border px-3 text-sm"
                />
                <Select
                  value={paymentMethod || '__all__'}
                  onValueChange={(value) => {
                    setPaymentPage(1);
                    setPaymentMethod(value === '__all__' ? '' : (value as PaymentMethodType));
                  }}
                >
                  <SelectTrigger className="w-[160px] rounded-none">
                    <SelectValue placeholder="Semua Metode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Metode</SelectItem>
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={paymentKind || '__all__'}
                  onValueChange={(value) => {
                    setPaymentPage(1);
                    setPaymentKind(value === '__all__' ? '' : (value as PaymentKindType));
                  }}
                >
                  <SelectTrigger className="w-[160px] rounded-none">
                    <SelectValue placeholder="Semua Jenis" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Jenis</SelectItem>
                    {Object.entries(PAYMENT_KIND_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {canWrite && (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-none px-4"
                  onClick={() => setPaymentDialogOpen(true)}
                >
                  <Plus className="size-4" />
                  Catat Pembayaran
                </Button>
              )}
            </div>
          }
          footer={
            paymentsQuery.data ? (
              <Pagination
                page={paymentsQuery.data.pagination.page}
                totalPages={paymentsQuery.data.pagination.totalPages}
                totalItems={paymentsQuery.data.pagination.total}
                itemLabel="pembayaran"
                onPageChange={setPaymentPage}
                disabled={paymentsQuery.isLoading}
              />
            ) : undefined
          }
        />
      )}

      {activeTab === 'refunds' && (
        <DataTable
          columns={refundColumns}
          data={refundsQuery.data?.refunds ?? []}
          getRowKey={(ref) => ref.refundId}
          isLoading={refundsQuery.isLoading}
          isFetching={refundsQuery.isFetching}
          isError={refundsQuery.isError}
          errorMessage={
            refundsQuery.isError ? getErrorMessage(refundsQuery.error, 'Gagal memuat pengajuan refund.') : null
          }
          onRetry={() => void refundsQuery.refetch()}
          emptyMessage="Belum ada pengajuan refund."
          toolbar={
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  placeholder="Cari ID refund, registrasi, siswa..."
                  value={refundSearch}
                  onChange={(e) => {
                    setRefundPage(1);
                    setRefundSearch(e.target.value);
                  }}
                  className="bg-background text-foreground h-9 rounded-none border px-3 text-sm"
                />
                <Select
                  value={refundEligibility || '__all__'}
                  onValueChange={(value) => {
                    setRefundPage(1);
                    setRefundEligibility(value === '__all__' ? '' : (value as 'true' | 'false'));
                  }}
                >
                  <SelectTrigger className="w-[210px] rounded-none">
                    <SelectValue placeholder="Semua Status Kelayakan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Status Kelayakan</SelectItem>
                    <SelectItem value="true">Layak Dipertimbangkan</SelectItem>
                    <SelectItem value="false">Tidak Layak Refund</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {canWrite && (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-none px-4"
                  onClick={() => setRefundDialogOpen(true)}
                >
                  <Plus className="size-4" />
                  Catat Pengajuan Refund
                </Button>
              )}
            </div>
          }
          footer={
            refundsQuery.data ? (
              <Pagination
                page={refundsQuery.data.pagination.page}
                totalPages={refundsQuery.data.pagination.totalPages}
                totalItems={refundsQuery.data.pagination.total}
                itemLabel="pengajuan"
                onPageChange={setRefundPage}
                disabled={refundsQuery.isLoading}
              />
            ) : undefined
          }
        />
      )}

      <LedgerFormDialog
        open={ledgerDialogOpen}
        onOpenChange={setLedgerDialogOpen}
        editingLedger={editingLedger}
        isSubmitting={mutations.createLedger.isPending || mutations.updateLedger.isPending}
        onSubmitValues={handleLedgerSubmit}
      />

      <PaymentFormDialog
        open={paymentDialogOpen}
        onOpenChange={setPaymentDialogOpen}
        isSubmitting={mutations.createPayment.isPending}
        onSubmitValues={handlePaymentSubmit}
      />

      <PaymentDetailDialog
        open={Boolean(detailPaymentId)}
        onOpenChange={(open) => !open && setDetailPaymentId(null)}
        detail={paymentDetailQuery.data ?? null}
        isLoading={paymentDetailQuery.isLoading}
      />

      <RefundFormDialog
        open={refundDialogOpen}
        onOpenChange={setRefundDialogOpen}
        isSubmitting={mutations.createRefund.isPending}
        onSubmitValues={handleRefundSubmit}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={deleteTarget?.kind === 'ledger' ? 'Hapus Transaksi Kas' : 'Hapus Pembayaran'}
        description="Yakin ingin menghapus data transaksi ini? Tindakan ini tidak dapat dibatalkan."
        isDeleting={mutations.deleteLedger.isPending || mutations.deletePayment.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default FinancePage;
