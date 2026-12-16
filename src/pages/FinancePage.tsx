import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Edit3, Eye, Plus, Printer, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import {
  LedgerFormDialog,
  PaymentDetailDialog,
  PaymentFormDialog,
  RefundFormDialog,
} from '@/components/finance/FinanceDialogs';
import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  const [selectedMonth, setSelectedMonth] = useState('');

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

  const summaryParams = useMemo(
    () =>
      selectedMonth
        ? {
            month: selectedMonth,
          }
        : {},
    [selectedMonth],
  );
  const ledgerParams = useMemo(
    () => ({
      search: ledgerSearch.trim() || undefined,
      txType: ledgerTxType || undefined,
      category: ledgerCategory || undefined,
      month: selectedMonth || undefined,
      page: ledgerPage,
      limit: 20,
    }),
    [ledgerSearch, ledgerTxType, ledgerCategory, selectedMonth, ledgerPage],
  );
  const paymentParams = useMemo(
    () => ({
      search: paymentSearch.trim() || undefined,
      method: paymentMethod || undefined,
      paymentKind: paymentKind || undefined,
      month: selectedMonth || undefined,
      page: paymentPage,
      limit: 20,
    }),
    [paymentSearch, paymentMethod, paymentKind, selectedMonth, paymentPage],
  );
  const refundParams = useMemo(
    () => ({
      search: refundSearch.trim() || undefined,
      isEligible: refundEligibility || undefined,
      page: refundPage,
      limit: 20,
    }),
    [refundSearch, refundEligibility, refundPage],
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
        month: selectedMonth || undefined,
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
        month: selectedMonth || undefined,
      });
      const printWindow = window.open('', '_blank', 'width=900,height=700');
      if (printWindow) {
        printWindow.document.write(
          `<pre style="font-family:monospace;padding:24px;">${JSON.stringify(report, null, 2)}</pre>`,
        );
        printWindow.document.close();
        printWindow.print();
      }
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
                      className="size-8 rounded-lg"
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
                      className="text-destructive hover:text-destructive size-8 rounded-lg"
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
              className="size-8 rounded-lg"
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
                className="text-destructive hover:text-destructive size-8 rounded-lg"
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
                  className="h-8 rounded-lg px-2.5 text-xs"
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
            value: summaryQuery.isLoading ? '...' : formatRupiah(summary?.totals.totalIncomeIdr),
            tone: 'success',
          },
          {
            label: 'Total Pengeluaran',
            value: summaryQuery.isLoading ? '...' : formatRupiah(summary?.totals.totalExpenseIdr),
            tone: 'danger',
          },
          {
            label: 'Arus Kas Bersih',
            value: summaryQuery.isLoading ? '...' : formatRupiah(summary?.totals.netCashflowIdr),
            tone: netCashflowNumber >= 0 ? 'default' : 'danger',
          },
          {
            label: 'Pengajuan Refund',
            value: summaryQuery.isLoading ? '...' : (summary?.refundStats.totalRequests ?? 0),
          },
        ]}
        actions={
          <>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setLedgerPage(1);
                setPaymentPage(1);
              }}
              className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
            />
            {selectedMonth && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-lg px-3 text-xs"
                onClick={() => setSelectedMonth('')}
              >
                Semua Periode
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-lg px-3"
              disabled={exportingCsv}
              onClick={() => void handleExportCsv(activeTab === 'payments' ? 'payments' : 'ledger')}
            >
              <Download className="size-4" />
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 rounded-lg px-3.5"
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
              className="h-9 rounded-lg px-3"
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
            className="h-9 rounded-lg px-3.5"
            onClick={() => setActiveTab(tab.id as FinanceTab)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="gap-0 overflow-hidden rounded-xl py-0 shadow-none lg:col-span-2">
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
                {summary?.breakdownByCategory.map((item) => (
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
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="space-y-4">
            <Card className="rounded-xl shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-base font-medium">Metode Pembayaran Siswa</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {(['transfer', 'qris', 'tunai'] as PaymentMethodType[]).map((method) => {
                  const stat = summary?.payments.byMethod[method];
                  return (
                    <div key={method} className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {PAYMENT_METHOD_LABELS[method]} ({stat?.count ?? 0}
                        x)
                      </span>
                      <span className="text-foreground font-mono font-medium tabular-nums">
                        {formatRupiah(stat?.amountIdr)}
                      </span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="rounded-xl shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-base font-medium">Jenis Pembayaran</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {(['dp', 'pelunasan'] as PaymentKindType[]).map((kind) => {
                  const stat = summary?.payments.byKind[kind];
                  return (
                    <div key={kind} className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {PAYMENT_KIND_LABELS[kind]} ({stat?.count ?? 0}
                        x)
                      </span>
                      <span className="text-foreground font-mono font-medium tabular-nums">
                        {formatRupiah(stat?.amountIdr)}
                      </span>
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
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
                />
                <select
                  value={ledgerTxType}
                  onChange={(e) => {
                    setLedgerPage(1);
                    setLedgerTxType(e.target.value as TransactionTypeValue | '');
                  }}
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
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
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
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
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-lg px-4"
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
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
                />
                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentPage(1);
                    setPaymentMethod(e.target.value as PaymentMethodType | '');
                  }}
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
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
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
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
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-lg px-4"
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
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
                />
                <select
                  value={refundEligibility}
                  onChange={(e) => {
                    setRefundPage(1);
                    setRefundEligibility(e.target.value as '' | 'true' | 'false');
                  }}
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
                >
                  <option value="">Semua Status Kelayakan</option>
                  <option value="true">Layak Dipertimbangkan</option>
                  <option value="false">Tidak Layak Refund</option>
                </select>
              </div>

              {canWrite && (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-lg px-4"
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
