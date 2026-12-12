import { useCallback, useEffect, useRef, useState } from "react";
import {
  Clock,
  History,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  TriangleAlert,
} from "lucide-react";

import { LevelRecommendation } from "@/components/ai/LevelRecommendation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { askFaq } from "@/services/ai/aiService";
import { faqService } from "@/services/faq/faqService";
import { ApiError, type FaqResult } from "@/types/ai.type";
import type { FaqHistoryListResponse, FaqQueryStatusType } from "@/types/faq.types";

const MAX_LENGTH = 500;
const SLOW_AFTER_MS = 8_000;

const EXAMPLES = [
  "Berapa harga kelas HSK?",
  "Kapan kelas dimulai?",
  "Apa bedanya kelas online dan offline?",
  "Apakah bisa refund?",
];

const INITIAL_HISTORY: FaqHistoryListResponse = {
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

type ActiveTab = "ask" | "history";

interface Entry {
  id: number;
  question: string;
  result: FaqResult;
}

export default function AiAssistantPage() {
  const { session, role } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>("ask");

  // State tanya FAQ
  const [question, setQuestion] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);

  // State riwayat FAQ dari backend
  const [historyData, setHistoryData] = useState<FaqHistoryListResponse>(INITIAL_HISTORY);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FaqQueryStatusType | "">("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const loadHistories = useCallback(async () => {
    if (!session) return;
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const res = await faqService.getHistories({
        search,
        status: statusFilter,
        startDate,
        endDate,
        page,
        limit: 10,
      });
      setHistoryData(res);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Gagal memuat riwayat FAQ."
      );
    } finally {
      setLoadingHistory(false);
    }
  }, [session, search, statusFilter, startDate, endDate, page]);

  useEffect(() => {
    void loadHistories();
  }, [loadHistories]);

  // Tampilkan pesan "layanan sedang bangun" bila menunggu lama.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [loading]);

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!session || !trimmed || loading) return;
    setError(null);
    setLoading(true);
    try {
      const result = await askFaq(session.accessToken, trimmed);
      setEntries((prev) => [{ id: nextId.current++, question: trimmed, result }, ...prev]);
      setQuestion("");
      setPage(1);
      await loadHistories();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.");
      await loadHistories();
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteHistory(faqId: string) {
    setHistoryError(null);
    try {
      await faqService.deleteHistory(faqId);
      await loadHistories();
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Gagal menghapus riwayat FAQ."
      );
    }
  }

  function handleResetFilters() {
    setSearch("");
    setStatusFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  const hasActiveFilter = Boolean(search || statusFilter || startDate || endDate);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Header & Navigasi Tab */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Asisten AI</h1>
          <p className="text-sm text-muted-foreground">
            Tanya seputar program, harga, dan jadwal, lalu pantau riwayat respons AI. Periksa kembali jawaban sebelum diteruskan ke calon siswa.
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant={activeTab === "ask" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("ask")}
          >
            <MessageSquarePlus className="size-4" />
            Tanya FAQ
          </Button>
          <Button
            type="button"
            variant={activeTab === "history" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("history")}
          >
            <History className="size-4" />
            Riwayat ({historyData.summary.total})
          </Button>
        </div>
      </div>

      {/* TAB 1: TANYA FAQ */}
      {activeTab === "ask" && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Ajukan Pertanyaan</CardTitle>
              <CardDescription>
                Tekan <kbd className="rounded border px-1.5 py-0.5 text-xs">Ctrl</kbd> +{" "}
                <kbd className="rounded border px-1.5 py-0.5 text-xs">Enter</kbd> untuk mengirim cepat.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit(question);
                }}
                className="flex flex-col gap-3"
              >
                <label htmlFor="faq-question" className="sr-only">
                  Pertanyaan
                </label>
                <Textarea
                  id="faq-question"
                  value={question}
                  maxLength={MAX_LENGTH}
                  placeholder="Contoh: Berapa harga HSK 2?"
                  disabled={loading}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void submit(question);
                    }
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {question.length}/{MAX_LENGTH} karakter
                  </span>
                  <Button type="submit" disabled={loading || question.trim().length === 0}>
                    {loading ? <Loader2 className="animate-spin" /> : <Send />}
                    {loading ? "Mencari jawaban..." : "Tanya"}
                  </Button>
                </div>
              </form>

              <div className="border-t pt-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Contoh pertanyaan cepat:
                </p>
                <div className="flex flex-wrap gap-2" aria-label="Contoh pertanyaan">
                  {EXAMPLES.map((example) => (
                    <Button
                      key={example}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={loading}
                      onClick={() => void submit(example)}
                    >
                      {example}
                    </Button>
                  ))}
                </div>
              </div>

              {slow && (
                <p className="rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground" role="status">
                  Layanan AI sedang bangun, ini bisa memakan waktu sampai satu menit. Mohon tunggu.
                </p>
              )}
            </CardContent>
          </Card>

          {error && (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>Pertanyaan belum terjawab</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {entries.length === 0 && !loading && !error && (
            <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              Belum ada jawaban di sesi ini. Ketik pertanyaan di atas atau klik salah satu contoh.
            </div>
          )}

          <div className="flex flex-col gap-4" aria-live="polite">
            {entries.map(({ id, question: q, result }) => (
              <Card key={id} className="gap-3 py-5">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardDescription>Pertanyaan</CardDescription>
                    <Badge variant={result.mode === "generative" ? "secondary" : "outline"}>
                      {result.mode === "generative" ? "Dijawab AI" : "Mode cadangan"}
                    </Badge>
                  </div>
                  <CardTitle className="text-base">{q}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{result.answer}</p>
                  {result.mode === "fallback" && (
                    <p className="text-xs text-muted-foreground">
                      AI generatif sedang tidak tersedia, jadi jawaban berupa kutipan data program.
                    </p>
                  )}
                  {result.sources.length > 0 && (
                    <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                      <p className="mb-1 font-semibold text-foreground">Sumber</p>
                      <ul className="list-inside list-disc space-y-0.5">
                        {result.sources.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Sementara di sini untuk menguji integrasi. Pindahkan ke form pre-test siswa nanti. */}
          {role === "admin" && <LevelRecommendation />}
        </div>
      )}

      {/* TAB 2: RIWAYAT FAQ */}
      {activeTab === "history" && (
        <div className="flex flex-col gap-5">
          {/* Ringkasan Metrik */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card className="py-4">
              <CardContent className="px-4">
                <div className="text-xs text-muted-foreground">Total Kueri</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">{historyData.summary.total}</div>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent className="px-4">
                <div className="text-xs text-muted-foreground">Berhasil</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">{historyData.summary.successCount}</div>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent className="px-4">
                <div className="text-xs text-muted-foreground">Gagal</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">{historyData.summary.failedCount}</div>
              </CardContent>
            </Card>
            <Card className="py-4">
              <CardContent className="px-4">
                <div className="text-xs text-muted-foreground">Rata-rata Latensi</div>
                <div className="mt-1 text-2xl font-bold tabular-nums">
                  {historyData.summary.averageResponseTimeMs} ms
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Daftar Riwayat Tersimpan</CardTitle>
                <CardDescription>
                  Filter riwayat berdasarkan kata kunci, status respons, atau rentang tanggal.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {hasActiveFilter && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw className="size-4" />
                    Reset
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadHistories()}
                  disabled={loadingHistory}
                >
                  <RefreshCw className={loadingHistory ? "animate-spin" : ""} />
                  Muat Ulang
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Filter Bar */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  placeholder="Cari pertanyaan / jawaban..."
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setPage(1);
                    setStatusFilter(e.target.value as FaqQueryStatusType | "");
                  }}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  <option value="">Semua Status</option>
                  <option value="success">Berhasil (success)</option>
                  <option value="failed">Gagal (failed)</option>
                </select>
                <input
                  type="date"
                  aria-label="Tanggal mulai"
                  value={startDate}
                  onChange={(e) => {
                    setPage(1);
                    setStartDate(e.target.value);
                  }}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  aria-label="Tanggal akhir"
                  value={endDate}
                  onChange={(e) => {
                    setPage(1);
                    setEndDate(e.target.value);
                  }}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>

              {historyError && (
                <Alert variant="destructive">
                  <TriangleAlert />
                  <AlertTitle>Gagal memuat riwayat</AlertTitle>
                  <AlertDescription>{historyError}</AlertDescription>
                </Alert>
              )}

              {/* Daftar Item Riwayat */}
              <div className="divide-y rounded-xl border">
                {loadingHistory ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    Memuat riwayat FAQ...
                  </div>
                ) : historyData.histories.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    Tidak ada riwayat FAQ yang cocok.
                  </div>
                ) : (
                  historyData.histories.map((item) => (
                    <div
                      key={item.faqId}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{item.pertanyaan}</span>
                          <Badge variant={item.status === "success" ? "secondary" : "outline"}>
                            {item.status}
                          </Badge>
                          {item.mode && <Badge variant="outline">{item.mode}</Badge>}
                        </div>

                        {item.status === "success" ? (
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                            {item.jawaban ?? "-"}
                          </p>
                        ) : (
                          <p className="text-xs font-medium text-destructive">
                            {item.errorMessage ?? "Gagal memproses permintaan"}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            {new Date(item.createdAt).toLocaleString("id-ID")}
                          </span>
                          {item.responseTimeMs !== null && (
                            <span>• {item.responseTimeMs} ms</span>
                          )}
                          {item.requestedByEmail && (
                            <span>• {item.requestedByEmail}</span>
                          )}
                        </div>
                      </div>

                      {role === "admin" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDeleteHistory(item.faqId)}
                          className="shrink-0 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                          Hapus
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Paginasi */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                <span>
                  Halaman {historyData.pagination.page} dari {historyData.pagination.totalPages} ({historyData.pagination.total} riwayat)
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= historyData.pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(historyData.pagination.totalPages, p + 1))
                    }
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}