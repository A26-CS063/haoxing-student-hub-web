import { useMemo, useState, type FormEvent } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useFaqHistoryQuery, useFaqMutations } from '@/hooks/queries/useFaqQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import type { FaqAskResult, FaqHistoryRecord, FaqQueryStatusType } from '@/types/faq.types';

export function FaqPage() {
  const { canWrite } = useAuth();
  const [question, setQuestion] = useState('');
  const [latestAnswer, setLatestAnswer] = useState<FaqAskResult | null>(null);
  const [deletingItem, setDeletingItem] = useState<FaqHistoryRecord | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FaqQueryStatusType | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page,
      limit: 20,
    }),
    [search, statusFilter, startDate, endDate, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useFaqHistoryQuery(queryParams);
  const { askFaq, deleteFaqHistory } = useFaqMutations();

  const histories = data?.histories ?? [];
  const summary = data?.summary ?? {
    total: 0,
    successCount: 0,
    failedCount: 0,
    averageResponseTimeMs: 0,
  };
  const pagination = data?.pagination ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3 || trimmed.length > 500) {
      toast.error('Pertanyaan FAQ harus sepanjang 3 sampai 500 karakter.');
      return;
    }

    const answer = await askFaq.mutateAsync({
      pertanyaan: trimmed,
    });
    setLatestAnswer(answer);
    setQuestion('');
    setPage(1);
    toast.success(`Jawaban dihasilkan dalam ${answer.responseTimeMs} ms.`);
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    await deleteFaqHistory.mutateAsync(deletingItem.faqId);
    setDeletingItem(null);
  };

  const faqColumns = useMemo<DataTableColumn<FaqHistoryRecord>[]>(
    () => [
      {
        key: 'qa',
        header: 'Pertanyaan & Jawaban',
        skeletonWidthClass: 'w-64',
        render: (item) => (
          <div className="max-w-xl space-y-1">
            <div className="text-foreground font-medium">{item.pertanyaan}</div>
            {item.status === 'success' ? (
              <div className="text-muted-foreground line-clamp-3 text-xs">{item.jawaban ?? '-'}</div>
            ) : (
              <div className="text-destructive text-xs">{item.errorMessage ?? 'Gagal memproses permintaan'}</div>
            )}
            {item.sumber.length > 0 && (
              <div className="text-muted-foreground font-mono text-[11px]">Sumber: {item.sumber.join(', ')}</div>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        skeletonWidthClass: 'w-20',
        render: (item) => (
          <StatusBadge tone={item.status === 'success' ? 'success' : 'danger'}>{item.status}</StatusBadge>
        ),
      },
      {
        key: 'mode',
        header: 'Mode / Latensi',
        skeletonWidthClass: 'w-24',
        render: (item) => (
          <div className="font-mono text-xs">
            <div className="text-foreground">{item.mode ?? '-'}</div>
            <div className="text-muted-foreground">
              {item.responseTimeMs !== null ? `${item.responseTimeMs} ms` : '-'}
            </div>
          </div>
        ),
      },
      {
        key: 'time',
        header: 'Waktu',
        skeletonWidthClass: 'w-28',
        render: (item) => (
          <div className="text-muted-foreground font-mono text-xs">
            <div>{new Date(item.createdAt).toLocaleString('id-ID')}</div>
            {item.requestedByEmail && <div>{item.requestedByEmail}</div>}
          </div>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-16',
              render: (item: FaqHistoryRecord) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletingItem(item)}
                  className="text-destructive hover:text-destructive h-8 rounded-lg px-2.5 text-xs"
                >
                  <Trash2 className="size-3.5" />
                  Hapus
                </Button>
              ),
            },
          ]
        : []),
    ],
    [canWrite],
  );

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Sistem"
        title="Asisten FAQ & Riwayat Gen AI"
        description="Tanyakan informasi program, aturan, atau alur pendaftaran serta pantau riwayat kueri AI."
        stats={[
          {
            label: 'Total Kueri',
            value: summary.total,
          },
          {
            label: 'Berhasil',
            value: summary.successCount,
            tone: 'success',
          },
          {
            label: 'Gagal',
            value: summary.failedCount,
            tone: summary.failedCount > 0 ? 'danger' : 'default',
          },
          {
            label: 'Rata-rata Respons',
            value: `${summary.averageResponseTimeMs} ms`,
          },
        ]}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9 rounded-lg px-3.5"
          >
            <RefreshCw className={isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Muat Ulang Riwayat
          </Button>
        }
      />

      <form onSubmit={(e) => void handleAskSubmit(e)} className="bg-card space-y-3 rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <label htmlFor="faq-question-input" className="font-heading text-foreground text-base font-medium">
            Ajukan Pertanyaan FAQ
          </label>
          <span className="text-muted-foreground font-mono text-xs">
            {question.trim().length}
            /500 karakter (min. 3)
          </span>
        </div>
        <textarea
          id="faq-question-input"
          rows={3}
          maxLength={500}
          placeholder="Contoh: Bagaimana alur pre-test dan penentuan level HSK / Shuo?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="bg-background w-full rounded-lg border px-3.5 py-2.5 text-sm"
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={askFaq.isPending} className="h-10 rounded-lg px-6 font-medium">
            {askFaq.isPending ? 'Memproses AI...' : 'Kirim Pertanyaan'}
          </Button>
        </div>

        {latestAnswer && (
          <div className="bg-muted/40 space-y-2 rounded-xl border p-4 text-sm">
            <div className="text-muted-foreground font-mono text-xs">Pertanyaan: {latestAnswer.pertanyaan}</div>
            <div className="text-foreground font-medium whitespace-pre-line">{latestAnswer.jawaban}</div>
            <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-xs">
              <span>
                Mode: {latestAnswer.mode ?? '-'} · {latestAnswer.responseTimeMs} ms
              </span>
              {latestAnswer.sumber.length > 0 && <span>Sumber: {latestAnswer.sumber.join(', ')}</span>}
            </div>
          </div>
        )}
      </form>

      <DataTable
        columns={faqColumns}
        data={histories}
        getRowKey={(item) => item.faqId}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={isError ? getErrorMessage(error, 'Gagal memuat riwayat FAQ.') : null}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada riwayat FAQ."
        toolbar={
          <div className="grid gap-2.5 md:grid-cols-4">
            <input
              type="text"
              placeholder="Cari pertanyaan, jawaban, error..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              className="bg-background h-9 rounded-lg border px-3 text-sm"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value as FaqQueryStatusType | '');
              }}
              className="bg-background h-9 rounded-lg border px-3 text-sm"
            >
              <option value="">Semua Status</option>
              <option value="success">Berhasil (success)</option>
              <option value="failed">Gagal (failed)</option>
            </select>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPage(1);
                setStartDate(e.target.value);
              }}
              className="bg-background h-9 rounded-lg border px-3 text-sm"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPage(1);
                setEndDate(e.target.value);
              }}
              className="bg-background h-9 rounded-lg border px-3 text-sm"
            />
          </div>
        }
        footer={
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemLabel="riwayat"
            onPageChange={setPage}
            disabled={isLoading}
          />
        }
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => !open && setDeletingItem(null)}
        title="Hapus Riwayat FAQ"
        description="Yakin ingin menghapus riwayat pertanyaan FAQ ini?"
        isDeleting={deleteFaqHistory.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default FaqPage;
