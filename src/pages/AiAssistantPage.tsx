import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import {
  ArrowUp,
  Check,
  Clock,
  Copy,
  History,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Trash2,
  TriangleAlert,
} from 'lucide-react';

import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DateRangePicker } from '@/components/portal/DateRangePicker';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Bubble, BubbleContent } from '@/components/ui/bubble';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker';
import { Message, MessageContent, MessageFooter } from '@/components/ui/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/components/ui/message-scroller';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/context/AuthContext';
import { useFaqHistoryQuery, useFaqMutations } from '@/hooks/queries/useFaqQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import { askFaq } from '@/services/ai/aiService';
import { ApiError, type FaqResult } from '@/types/ai.type';
import type { FaqHistoryRecord, FaqQueryStatusType } from '@/types/faq.types';

const MAX_LENGTH = 500;

const SLOW_AFTER_MS = 8_000;

const EXAMPLES = [
  'Berapa harga kelas HSK?',
  'Kapan kelas dimulai?',
  'Apa bedanya kelas online dan offline?',
  'Apakah bisa refund?',
];

const THREAD_HEIGHT = 'h-[60svh] min-h-96';

type ActiveTab = 'ask' | 'history';

interface Entry {
  id: number;
  question: string;
  result: FaqResult;
}

interface FailedTurn {
  question: string;
  message: string;
}

export default function AiAssistantPage() {
  const { session, role } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('ask');

  const [question, setQuestion] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);

  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [failed, setFailed] = useState<FailedTurn | null>(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  const [elapsed, setElapsed] = useState(0);

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const nextId = useRef(1);
  const copyTimer = useRef<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FaqQueryStatusType | ''>('');
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [deletingItem, setDeletingItem] = useState<FaqHistoryRecord | null>(null);

  const historyParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      startDate: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined,
      endDate: dateRange?.from ? format(dateRange.to ?? dateRange.from, 'yyyy-MM-dd') : undefined,
      page,
      limit: 10,
    }),
    [search, statusFilter, dateRange, page],
  );

  const historyQuery = useFaqHistoryQuery(historyParams, Boolean(session));
  const { deleteFaqHistory } = useFaqMutations();

  const historyData = historyQuery.data ?? {
    histories: [],
    summary: {
      total: 0,
      successCount: 0,
      failedCount: 0,
      averageResponseTimeMs: 0,
    },
    pagination: {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    },
  };
  const loadingHistory = historyQuery.isLoading;
  const historyError = historyQuery.isError ? getErrorMessage(historyQuery.error, 'Gagal memuat riwayat FAQ.') : null;

  useEffect(() => {
    if (!loading) {
      setElapsed(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!session || !trimmed || loading) return;

    setFailed(null);
    setQuestion('');
    setPendingQuestion(trimmed);
    setLoading(true);
    const slowTimer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    try {
      const result = await askFaq(session.accessToken, trimmed);

      setEntries((prev) => [
        ...prev,
        {
          id: nextId.current++,
          question: trimmed,
          result,
        },
      ]);
      setPage(1);
      void historyQuery.refetch();
    } catch (err: unknown) {
      setFailed({
        question: trimmed,
        message: err instanceof ApiError ? err.message : 'Terjadi kesalahan. Coba lagi.',
      });
      void historyQuery.refetch();
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
      setPendingQuestion(null);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  async function handleCopy(id: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  }

  function handleNewChat() {
    setEntries([]);
    setFailed(null);
    setQuestion('');
  }

  async function handleConfirmDeleteHistory() {
    if (!deletingItem) return;
    await deleteFaqHistory.mutateAsync(deletingItem.faqId);
    setDeletingItem(null);
  }

  function handleResetFilters() {
    setSearch('');
    setStatusFilter('');
    setDateRange(undefined);
    setPage(1);
  }

  const hasActiveFilter = Boolean(search || statusFilter || dateRange?.from);

  const hasThread = entries.length > 0 || pendingQuestion !== null || failed !== null;

  return (
    <div className="flex w-full flex-col">
      <PortalPageHeader
        tag="AI"
        title="Asisten AI"
        description="Tanya seputar program, harga, dan jadwal, lalu pantau riwayat respons AI. Periksa kembali jawaban sebelum diteruskan ke calon siswa."
        stats={
          activeTab === 'history'
            ? [
                {
                  label: 'Total Kueri',
                  value: historyData.summary.total,
                },
                {
                  label: 'Berhasil',
                  value: historyData.summary.successCount,
                  tone: 'success',
                },
                {
                  label: 'Gagal',
                  value: historyData.summary.failedCount,
                  tone: historyData.summary.failedCount > 0 ? 'danger' : 'default',
                },
                {
                  label: 'Rata-rata Latensi',
                  value: `${historyData.summary.averageResponseTimeMs} ms`,
                },
              ]
            : undefined
        }
        actions={
          <>
            <Button
              type="button"
              variant={activeTab === 'ask' ? 'default' : 'outline'}
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => setActiveTab('ask')}
            >
              <MessageSquarePlus className="size-4" />
              Tanya FAQ
            </Button>
            <Button
              type="button"
              variant={activeTab === 'history' ? 'default' : 'outline'}
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => setActiveTab('history')}
            >
              <History className="size-4" />
              Riwayat ({historyData.summary.total})
            </Button>
          </>
        }
      />

      {activeTab === 'ask' && (
        <section className="border-t">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-6 md:px-10">
            <div className="flex min-h-8 items-center justify-between gap-3">
              {entries.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground rounded-lg"
                  onClick={handleNewChat}
                  disabled={loading}
                >
                  <RotateCcw className="size-4" />
                  Percakapan baru
                </Button>
              )}
            </div>

            {hasThread ? (
              // ---- Thread percakapan (Message Scroller menjaga posisi saat balasan masuk) ----
              <MessageScrollerProvider autoScroll>
                <MessageScroller className={`${THREAD_HEIGHT} border-y`}>
                  <MessageScrollerViewport>
                    <MessageScrollerContent className="gap-6 py-6">
                      {entries.map(({ id, question: q, result }) => (
                        <div key={id} className="flex flex-col gap-6">
                          <MessageScrollerItem messageId={`q-${id}`} scrollAnchor>
                            <Message align="end">
                              <MessageContent>
                                <Bubble align="end" variant="muted">
                                  <BubbleContent>{q}</BubbleContent>
                                </Bubble>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>

                          <MessageScrollerItem messageId={`a-${id}`}>
                            <Message>
                              <MessageContent className="gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
                                    <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
                                    asisten-haoxing
                                  </span>
                                  <Badge variant="outline" className="font-mono text-xs font-normal">
                                    {result.mode === 'generative' ? 'Dijawab AI' : 'Mode cadangan'}
                                  </Badge>
                                </div>

                                <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.answer}</p>

                                {result.mode === 'fallback' && (
                                  <p className="text-muted-foreground text-xs">
                                    AI generatif sedang tidak tersedia, jadi jawaban berupa kutipan data program.
                                  </p>
                                )}

                                {result.sources.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-muted-foreground font-mono text-xs">Sumber</span>
                                    {result.sources.map((s) => (
                                      <Badge key={s} variant="outline" className="font-normal">
                                        {s}
                                      </Badge>
                                    ))}
                                  </div>
                                )}

                                <MessageFooter>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground hover:text-foreground size-7"
                                    aria-label="Salin jawaban"
                                    title="Salin jawaban"
                                    onClick={() => void handleCopy(id, result.answer)}
                                  >
                                    {copiedId === id ? <Check className="size-4" /> : <Copy className="size-4" />}
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground hover:text-foreground size-7"
                                    aria-label="Tanyakan lagi"
                                    title="Tanyakan lagi"
                                    disabled={loading}
                                    onClick={() => void submit(q)}
                                  >
                                    <RotateCcw className="size-4" />
                                  </Button>
                                </MessageFooter>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>
                        </div>
                      ))}

                      {pendingQuestion !== null && (
                        <div className="flex flex-col gap-6">
                          <MessageScrollerItem messageId="q-pending" scrollAnchor>
                            <Message align="end">
                              <MessageContent>
                                <Bubble align="end" variant="muted">
                                  <BubbleContent>{pendingQuestion}</BubbleContent>
                                </Bubble>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>

                          <MessageScrollerItem messageId="a-pending">
                            <Message>
                              <MessageContent className="gap-3">
                                <div className="flex flex-wrap items-center gap-3">
                                  <Marker role="status">
                                    <MarkerIcon>
                                      <Spinner />
                                    </MarkerIcon>
                                    <MarkerContent className="shimmer">
                                      {slow ? 'Layanan AI sedang bangun, bisa sampai satu menit…' : 'Mencari jawaban…'}
                                    </MarkerContent>
                                  </Marker>
                                  <span className="text-muted-foreground font-mono text-xs tabular-nums">
                                    {elapsed} dtk
                                  </span>
                                </div>

                                <div className="flex flex-col gap-2" aria-hidden="true">
                                  <Skeleton className="h-3.5 w-11/12" />
                                  <Skeleton className="h-3.5 w-9/12" />
                                  <Skeleton className="h-3.5 w-6/12" />
                                </div>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>
                        </div>
                      )}

                      {failed !== null && (
                        <div className="flex flex-col gap-6">
                          <MessageScrollerItem messageId="q-failed" scrollAnchor>
                            <Message align="end">
                              <MessageContent>
                                <Bubble align="end" variant="muted">
                                  <BubbleContent>{failed.question}</BubbleContent>
                                </Bubble>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>

                          <MessageScrollerItem messageId="a-failed">
                            <Message>
                              <MessageContent className="gap-3">
                                <Alert variant="destructive">
                                  <TriangleAlert />
                                  <AlertTitle>Pertanyaan belum terjawab</AlertTitle>
                                  <AlertDescription>{failed.message}</AlertDescription>
                                </Alert>
                                <MessageFooter>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="rounded-lg"
                                    disabled={loading}
                                    onClick={() => void submit(failed.question)}
                                  >
                                    <RotateCcw className="size-4" />
                                    Coba lagi
                                  </Button>
                                </MessageFooter>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>
                        </div>
                      )}
                    </MessageScrollerContent>
                  </MessageScrollerViewport>

                  <MessageScrollerButton />
                </MessageScroller>
              </MessageScrollerProvider>
            ) : (
              // ---- Empty state: belum ada percakapan ----
              <div
                className={`${THREAD_HEIGHT} flex flex-col items-center justify-center gap-3 border-y px-6 text-center`}
              >
                <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
                  <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
                  asisten-haoxing
                </span>
                <h2 className="font-heading text-2xl font-medium tracking-tighter text-balance md:text-3xl">
                  Apa yang ingin Anda tanyakan?
                </h2>
                <p className="text-muted-foreground max-w-md text-sm leading-relaxed">
                  Tanya seputar program, harga, dan jadwal. Ketik pertanyaan di bawah atau pilih salah satu saran.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2" aria-label="Saran pertanyaan">
              {EXAMPLES.map((example) => (
                <Button
                  key={example}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 rounded-lg"
                  disabled={loading}
                  onClick={() => void submit(example)}
                >
                  {example}
                </Button>
              ))}
            </div>

            <form
              ref={formRef}
              onSubmit={(e) => {
                e.preventDefault();
                void submit(question);
              }}
            >
              <label htmlFor="faq-question" className="sr-only">
                Pertanyaan
              </label>
              <InputGroup>
                <InputGroupTextarea
                  id="faq-question"
                  value={question}
                  maxLength={MAX_LENGTH}
                  placeholder="Contoh: Berapa harga HSK 2?"
                  disabled={loading}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="p-3"
                />
                <InputGroupAddon align="block-end">
                  <span className="text-muted-foreground font-mono text-xs tabular-nums">
                    {question.length}/{MAX_LENGTH}
                  </span>

                  <InputGroupButton
                    type="submit"
                    size="icon-sm"
                    variant="default"
                    className="ml-auto rounded-lg"
                    disabled={loading || question.trim().length === 0}
                    aria-label="Kirim pertanyaan"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <ArrowUp />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </form>

            <p className="text-muted-foreground text-center font-mono text-xs">Enter kirim · Shift+Enter baris baru</p>
          </div>
        </section>
      )}

      {activeTab === 'history' && (
        <section className="border-t">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 md:px-10">
            <div>
              <h2 className="font-heading text-lg font-medium tracking-tight">Daftar Riwayat Tersimpan</h2>
              <p className="text-muted-foreground text-sm">
                Filter riwayat berdasarkan kata kunci, status respons, atau rentang tanggal.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {hasActiveFilter && (
                <Button type="button" variant="ghost" size="sm" className="rounded-lg" onClick={handleResetFilters}>
                  <RotateCcw className="size-4" />
                  Reset
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={() => void historyQuery.refetch()}
                disabled={historyQuery.isFetching}
              >
                <RefreshCw className={historyQuery.isFetching ? 'animate-spin' : ''} />
                Muat Ulang
              </Button>
            </div>
          </div>

          <div className="grid gap-2.5 border-t px-6 py-4 sm:grid-cols-2 md:px-10 lg:grid-cols-3">
            <Input
              type="text"
              placeholder="Cari pertanyaan / jawaban..."
              value={search}
              className="rounded-none"
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
            <Select
              value={statusFilter || '__all__'}
              onValueChange={(value) => {
                setPage(1);
                setStatusFilter(value === '__all__' ? '' : (value as FaqQueryStatusType));
              }}
            >
              <SelectTrigger className="w-full rounded-none" aria-label="Filter status">
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                <SelectItem value="__all__" className="rounded-none">
                  Semua Status
                </SelectItem>
                <SelectItem value="success" className="rounded-none">
                  Berhasil (success)
                </SelectItem>
                <SelectItem value="failed" className="rounded-none">
                  Gagal (failed)
                </SelectItem>
              </SelectContent>
            </Select>
            <DateRangePicker
              value={dateRange}
              onChange={(range) => {
                setPage(1);
                setDateRange(range);
              }}
              align="end"
            />
          </div>

          {historyError && (
            <div className="px-6 pb-4 md:px-10">
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>Gagal memuat riwayat</AlertTitle>
                <AlertDescription>{historyError}</AlertDescription>
              </Alert>
            </div>
          )}

          <div className="divide-y border-t">
            {loadingHistory ? (
              Array.from({
                length: 4,
              }).map((_, idx) => (
                <div key={`faq-skel-${idx}`} className="space-y-2 px-6 py-4 md:px-10">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              ))
            ) : historyData.histories.length === 0 ? (
              <div className="text-muted-foreground px-6 py-10 text-center text-sm md:px-10">
                Tidak ada riwayat FAQ yang cocok.
              </div>
            ) : (
              historyData.histories.map((item) => (
                <div
                  key={item.faqId}
                  className="hover:bg-muted/40 flex flex-col justify-between gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-start md:px-10"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{item.pertanyaan}</span>
                      <StatusBadge tone={item.status === 'success' ? 'success' : 'danger'}>{item.status}</StatusBadge>
                      {item.mode && (
                        <Badge variant="outline" className="font-mono text-xs font-normal">
                          {item.mode}
                        </Badge>
                      )}
                    </div>

                    {item.status === 'success' ? (
                      <p className="text-muted-foreground text-xs leading-relaxed whitespace-pre-wrap">
                        {item.jawaban ?? '-'}
                      </p>
                    ) : (
                      <p className="text-destructive text-xs font-medium">
                        {item.errorMessage ?? 'Gagal memproses permintaan'}
                      </p>
                    )}

                    <div className="text-muted-foreground flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {new Date(item.createdAt).toLocaleString('id-ID')}
                      </span>
                      {item.responseTimeMs !== null && <span>• {item.responseTimeMs} ms</span>}
                      {item.requestedByEmail && <span>• {item.requestedByEmail}</span>}
                    </div>
                  </div>

                  {(role === 'admin' || role === 'owner') && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingItem(item)}
                      className="text-destructive hover:text-destructive shrink-0 rounded-lg"
                    >
                      <Trash2 className="size-4" />
                      Hapus
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>

          <Pagination
            page={historyData.pagination.page}
            totalPages={historyData.pagination.totalPages}
            totalItems={historyData.pagination.total}
            itemLabel="riwayat"
            onPageChange={setPage}
            disabled={loadingHistory}
            className="border-t"
          />
        </section>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => !open && setDeletingItem(null)}
        title="Hapus Riwayat FAQ"
        description="Yakin ingin menghapus riwayat pertanyaan FAQ ini?"
        isDeleting={deleteFaqHistory.isPending}
        onConfirm={handleConfirmDeleteHistory}
      />
    </div>
  );
}
