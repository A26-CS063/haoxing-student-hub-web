import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { faqService } from '@/services/faq/faqService';
import type {
  FaqAskResult,
  FaqHistoryListResponse,
  FaqQueryStatusType,
} from '@/types/faq.types';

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
    limit: 20,
    totalPages: 1,
  },
};

export function FaqPage() {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<FaqAskResult | null>(null);

  const [historyData, setHistoryData] =
    useState<FaqHistoryListResponse>(INITIAL_HISTORY);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Filter riwayat
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FaqQueryStatusType | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const fetchHistories = useCallback(async () => {
    setLoadingHistory(true);
    setErrorMsg(null);
    try {
      const res = await faqService.getHistories({
        search,
        status: statusFilter,
        startDate,
        endDate,
        page,
        limit: 20,
      });
      setHistoryData(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat riwayat FAQ.'
      );
    } finally {
      setLoadingHistory(false);
    }
  }, [search, statusFilter, startDate, endDate, page]);

  useEffect(() => {
    void fetchHistories();
  }, [fetchHistories]);

  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmed = question.trim();
    if (trimmed.length < 3 || trimmed.length > 500) {
      setErrorMsg('Pertanyaan FAQ harus sepanjang 3 sampai 500 karakter.');
      return;
    }

    setAsking(true);
    try {
      const answer = await faqService.ask({ pertanyaan: trimmed });
      setLatestAnswer(answer);
      setQuestion('');
      setInfoMsg(`Jawaban dihasilkan dalam ${answer.responseTimeMs} ms.`);
      setPage(1);
      await fetchHistories();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memproses pertanyaan FAQ.'
      );
      await fetchHistories();
    } finally {
      setAsking(false);
    }
  };

  const handleDeleteHistory = async (faqId: string) => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await faqService.deleteHistory(faqId);
      setInfoMsg('Riwayat FAQ berhasil dihapus.');
      await fetchHistories();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus riwayat FAQ.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-heading text-3xl font-semibold text-primary">
            Asisten FAQ & Riwayat Gen AI
          </h1>
          <p className="text-sm text-muted-foreground">
            Tanyakan informasi program, aturan, atau alur pendaftaran serta pantau riwayat kueri AI.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => void fetchHistories()}
          disabled={loadingHistory}
          className="rounded-full px-4 font-semibold"
        >
          Muat Ulang Riwayat
        </Button>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Total Kueri</div>
          <div className="text-2xl font-bold">{historyData.summary.total}</div>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Berhasil</div>
          <div className="text-2xl font-bold">{historyData.summary.successCount}</div>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Gagal</div>
          <div className="text-2xl font-bold">{historyData.summary.failedCount}</div>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Rata-rata Respons</div>
          <div className="text-2xl font-bold">
            {historyData.summary.averageResponseTimeMs} ms
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="rounded-2xl border bg-brand-beige/60 px-4 py-3 text-sm font-semibold text-primary">
          {infoMsg}
        </div>
      )}

      {/* Form Tanya FAQ */}
      <form
        onSubmit={(e) => void handleAskSubmit(e)}
        className="space-y-3 rounded-3xl border bg-card p-6"
      >
        <div className="flex items-center justify-between">
          <label
            htmlFor="faq-question-input"
            className="text-sm font-bold text-primary"
          >
            Ajukan Pertanyaan FAQ
          </label>
          <span className="text-xs text-muted-foreground">
            {question.trim().length}/500 karakter (min. 3)
          </span>
        </div>
        <textarea
          id="faq-question-input"
          rows={3}
          maxLength={500}
          placeholder="Contoh: Bagaimana alur pre-test dan penentuan level HSK / Shuo?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm"
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={asking}
            className="rounded-full px-6 font-bold"
          >
            {asking ? 'Memproses AI...' : 'Kirim Pertanyaan'}
          </Button>
        </div>

        {latestAnswer && (
          <div className="space-y-2 rounded-2xl border bg-muted/40 p-4 text-sm">
            <div className="text-xs font-semibold text-muted-foreground">
              Pertanyaan: {latestAnswer.pertanyaan}
            </div>
            <div className="whitespace-pre-line font-medium text-foreground">
              {latestAnswer.jawaban}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
              <span>
                Mode: {latestAnswer.mode ?? '-'} • {latestAnswer.responseTimeMs} ms
              </span>
              {latestAnswer.sumber.length > 0 && (
                <span>Sumber: {latestAnswer.sumber.join(', ')}</span>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Filter Riwayat */}
      <div className="grid gap-3 md:grid-cols-4">
        <input
          type="text"
          placeholder="Cari pertanyaan, jawaban, error..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="rounded-xl border bg-background px-3.5 py-2 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value as FaqQueryStatusType | '');
          }}
          className="rounded-xl border bg-background px-3.5 py-2 text-sm"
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
          className="rounded-xl border bg-background px-3.5 py-2 text-sm"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setPage(1);
            setEndDate(e.target.value);
          }}
          className="rounded-xl border bg-background px-3.5 py-2 text-sm"
        />
      </div>

      {/* Tabel Riwayat */}
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="p-3">Pertanyaan & Jawaban</th>
              <th className="p-3">Status</th>
              <th className="p-3">Mode / Latensi</th>
              <th className="p-3">Waktu</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loadingHistory ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-muted-foreground">
                  Memuat riwayat FAQ...
                </td>
              </tr>
            ) : historyData.histories.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-4 text-center text-muted-foreground">
                  Belum ada riwayat FAQ.
                </td>
              </tr>
            ) : (
              historyData.histories.map((item) => (
                <tr key={item.faqId} className="border-b align-top last:border-b-0">
                  <td className="max-w-xl space-y-1 p-3">
                    <div className="font-semibold text-primary">
                      {item.pertanyaan}
                    </div>
                    {item.status === 'success' ? (
                      <div className="line-clamp-3 text-xs text-muted-foreground">
                        {item.jawaban ?? '-'}
                      </div>
                    ) : (
                      <div className="text-xs text-destructive">
                        {item.errorMessage ?? 'Gagal memproses permintaan'}
                      </div>
                    )}
                    {item.sumber.length > 0 && (
                      <div className="text-[11px] text-muted-foreground">
                        Sumber: {item.sumber.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.status === 'success'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="p-3 text-xs">
                    <div>{item.mode ?? '-'}</div>
                    <div className="text-muted-foreground">
                      {item.responseTimeMs !== null ? `${item.responseTimeMs} ms` : '-'}
                    </div>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground">
                    <div>{new Date(item.createdAt).toLocaleString('id-ID')}</div>
                    {item.requestedByEmail && <div>{item.requestedByEmail}</div>}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => void handleDeleteHistory(item.faqId)}
                      className="rounded-lg border px-2.5 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <span>
          Halaman {historyData.pagination.page} dari{' '}
          {historyData.pagination.totalPages} ({historyData.pagination.total} data)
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
    </div>
  );
}

export default FaqPage;