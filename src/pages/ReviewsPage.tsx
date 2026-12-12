import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Star, Trash2, X } from 'lucide-react';
import { reviewsService } from '@/services/reviews/reviewsService';
import type {
  CreateReviewPayload,
  ReviewListResponse,
  ReviewResponse,
  ReviewSentimentType,
  UpdateReviewPayload,
} from '@/types/review.types';

const INITIAL_REVIEWS: ReviewListResponse = {
  reviews: [],
  summary: {
    totalReviews: 0,
    averageRating: 0,
    positifCount: 0,
    negatifCount: 0,
    unlabeledCount: 0,
  },
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  },
};

export const ReviewsPage: React.FC = () => {
  const [data, setData] = useState<ReviewListResponse>(INITIAL_REVIEWS);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filter
  const [search, setSearch] = useState<string>('');
  const [studentIdFilter, setStudentIdFilter] = useState<string>('');
  const [ratingFilter, setRatingFilter] = useState<string>('');
  const [sentimentFilter, setSentimentFilter] = useState<'' | ReviewSentimentType>('');
  const [page, setPage] = useState<number>(1);

  // Modal tambah / edit
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ReviewResponse | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [formState, setFormState] = useState<{
    studentId: string;
    reviewDate: string;
    rating: number;
    reviewText: string;
    sentimentLabel: '' | ReviewSentimentType;
    labelSource: string;
  }>({
    studentId: '',
    reviewDate: new Date().toISOString().slice(0, 10),
    rating: 5,
    reviewText: '',
    sentimentLabel: '',
    labelSource: '',
  });

  const notifySuccess = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const parsedRating = ratingFilter ? Number(ratingFilter) : undefined;
      const res = await reviewsService.getAll({
        search: search || undefined,
        studentId: studentIdFilter || undefined,
        rating: parsedRating,
        sentimentLabel: sentimentFilter || undefined,
        page,
        limit: 20,
      });
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat ulasan siswa');
    } finally {
      setLoading(false);
    }
  }, [search, studentIdFilter, ratingFilter, sentimentFilter, page]);

  useEffect(() => {
    void fetchReviews();
  }, [fetchReviews]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormState({
      studentId: '',
      reviewDate: new Date().toISOString().slice(0, 10),
      rating: 5,
      reviewText: '',
      sentimentLabel: '',
      labelSource: '',
    });
    setShowModal(true);
  };

  const openEditModal = (item: ReviewResponse) => {
    setEditingItem(item);
    setFormState({
      studentId: item.studentId,
      reviewDate: item.reviewDate,
      rating: item.rating,
      reviewText: item.reviewText,
      sentimentLabel: item.sentimentLabel ?? '',
      labelSource: item.labelSource ?? '',
    });
    setShowModal(true);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const nextSentiment: ReviewSentimentType | null =
        formState.sentimentLabel === '' ? null : formState.sentimentLabel;
      const nextSource: string | null = formState.labelSource.trim()
        ? formState.labelSource.trim()
        : null;

      if (editingItem) {
        const payload: UpdateReviewPayload = {
          reviewDate: formState.reviewDate || undefined,
          rating: Number(formState.rating),
          reviewText: formState.reviewText.trim(),
          sentimentLabel: nextSentiment,
          labelSource: nextSource,
        };
        await reviewsService.update(editingItem.reviewId, payload);
        notifySuccess(`Ulasan ${editingItem.reviewId} berhasil diperbarui`);
      } else {
        const payload: CreateReviewPayload = {
          studentId: formState.studentId.trim(),
          reviewDate: formState.reviewDate || undefined,
          rating: Number(formState.rating),
          reviewText: formState.reviewText.trim(),
          sentimentLabel: nextSentiment,
          labelSource: nextSource,
        };
        const created = await reviewsService.create(payload);
        notifySuccess(`Ulasan ${created.reviewId} berhasil ditambahkan`);
      }

      setShowModal(false);
      await fetchReviews();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan ulasan siswa');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSentiment = async (
    item: ReviewResponse,
    nextLabel: ReviewSentimentType | null
  ) => {
    setErrorMsg(null);
    try {
      await reviewsService.update(item.reviewId, {
        sentimentLabel: nextLabel,
        labelSource: nextLabel ? item.labelSource || 'manual_portal' : null,
      });
      notifySuccess(`Label sentimen ${item.reviewId} diperbarui`);
      await fetchReviews();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memperbarui label sentimen'
      );
    }
  };

  const handleDeleteReview = async (item: ReviewResponse) => {
    if (!window.confirm(`Hapus ulasan ${item.reviewId}?`)) return;
    setErrorMsg(null);
    try {
      await reviewsService.delete(item.reviewId);
      notifySuccess(`Ulasan ${item.reviewId} berhasil dihapus`);
      await fetchReviews();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus ulasan');
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Ulasan Siswa
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola rating, komentar ulasan siswa, serta label sentimen positif/negatif.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Tambah Ulasan
          </button>
          <button
            type="button"
            onClick={() => void fetchReviews()}
            className="rounded-lg border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/50"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Ulasan</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.summary.totalReviews}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Rata-rata Rating</div>
          <div className="mt-1 inline-flex items-center gap-1.5 text-2xl font-bold tabular-nums text-foreground">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            {data.summary.averageRating.toFixed(2)}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Sentimen Positif</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
            {data.summary.positifCount}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">
            Negatif / Belum Berlabel
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.summary.negatifCount}{' '}
            <span className="text-sm font-normal text-muted-foreground">
              / {data.summary.unlabeledCount}
            </span>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Cari ID, siswa, isi ulasan..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={studentIdFilter}
            onChange={(e) => {
              setPage(1);
              setStudentIdFilter(e.target.value);
            }}
            placeholder="Filter ID Siswa..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <select
            value={ratingFilter}
            onChange={(e) => {
              setPage(1);
              setRatingFilter(e.target.value);
            }}
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">Semua Rating</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={String(r)}>
                {r} Bintang
              </option>
            ))}
          </select>
          <select
            value={sentimentFilter}
            onChange={(e) => {
              setPage(1);
              setSentimentFilter(e.target.value as '' | ReviewSentimentType);
            }}
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="">Semua Sentimen</option>
            <option value="positif">Positif</option>
            <option value="negatif">Negatif</option>
          </select>
        </div>

        {(search || studentIdFilter || ratingFilter || sentimentFilter) && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearch('');
              setStudentIdFilter('');
              setRatingFilter('');
              setSentimentFilter('');
            }}
            className="rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/50"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Tabel Ulasan */}
      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Siswa</th>
              <th className="p-3">Tanggal</th>
              <th className="p-3">Rating</th>
              <th className="p-3">Ulasan</th>
              <th className="p-3">Sentimen</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">
                  Memuat ulasan siswa...
                </td>
              </tr>
            ) : data.reviews.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">
                  Belum ada data ulasan siswa.
                </td>
              </tr>
            ) : (
              data.reviews.map((row) => (
                <tr key={row.reviewId} className="hover:bg-muted/20">
                  <td className="p-3 font-mono text-xs">{row.reviewId}</td>
                  <td className="p-3">
                    <div className="font-medium text-foreground">
                      {row.studentName ?? row.studentId}
                    </div>
                    <div className="text-xs text-muted-foreground">{row.studentId}</div>
                  </td>
                  <td className="p-3 text-xs tabular-nums text-muted-foreground">
                    {row.reviewDate}
                  </td>
                  <td className="p-3 font-semibold tabular-nums text-foreground">
                    {row.rating} / 5
                  </td>
                  <td className="max-w-md p-3 text-foreground">
                    <p className="line-clamp-2 text-sm">{row.reviewText}</p>
                    {row.labelSource && (
                      <span className="mt-1 inline-block text-[11px] text-muted-foreground">
                        Sumber: {row.labelSource}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <select
                      value={row.sentimentLabel ?? ''}
                      onChange={(e) => {
                        const val = e.target.value as '' | ReviewSentimentType;
                        void handleQuickSentiment(row, val === '' ? null : val);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        row.sentimentLabel === 'positif'
                          ? 'bg-emerald-50 text-emerald-800'
                          : row.sentimentLabel === 'negatif'
                            ? 'bg-rose-50 text-rose-800'
                            : 'bg-background text-muted-foreground'
                      }`}
                    >
                      <option value="">Belum Berlabel</option>
                      <option value="positif">Positif</option>
                      <option value="negatif">Negatif</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(row)}
                        className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                        title="Edit Ulasan"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteReview(row)}
                        className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                        title="Hapus Ulasan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Halaman {data.pagination.page} dari {data.pagination.totalPages} (
          {data.pagination.total} data)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
            className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      </div>

      {/* Modal Tambah / Edit Ulasan */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingItem ? `Edit Ulasan ${editingItem.reviewId}` : 'Tambah Ulasan Siswa'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveReview(e)} className="space-y-4">
              {!editingItem && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    ID Siswa *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: ST0001"
                    value={formState.studentId}
                    onChange={(e) =>
                      setFormState({ ...formState, studentId: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Tanggal Ulasan
                  </label>
                  <input
                    type="date"
                    value={formState.reviewDate}
                    onChange={(e) =>
                      setFormState({ ...formState, reviewDate: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Rating (1–5) *
                  </label>
                  <select
                    value={formState.rating}
                    onChange={(e) =>
                      setFormState({ ...formState, rating: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Bintang
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Isi Ulasan *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Tuliskan ulasan atau masukan siswa..."
                  value={formState.reviewText}
                  onChange={(e) =>
                    setFormState({ ...formState, reviewText: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Label Sentimen
                  </label>
                  <select
                    value={formState.sentimentLabel}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        sentimentLabel: e.target.value as '' | ReviewSentimentType,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Belum Berlabel</option>
                    <option value="positif">Positif</option>
                    <option value="negatif">Negatif</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Sumber Label (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: manual / ai_model"
                    value={formState.labelSource}
                    onChange={(e) =>
                      setFormState({ ...formState, labelSource: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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
    </div>
  );
};

export default ReviewsPage;