import React, { useMemo, useState } from 'react';
import { Edit3, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';

import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { ReviewFormDialog } from '@/components/reviews/ReviewFormDialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { useReviewMutations, useReviewsListQuery } from '@/hooks/queries/useReviewsQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import type { ReviewFormValues } from '@/schemas/review.schema';
import type { ReviewResponse, ReviewSentimentType } from '@/types/review.types';

export const ReviewsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [search, setSearch] = useState('');
  const [studentIdFilter, setStudentIdFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<'' | ReviewSentimentType>('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<ReviewResponse | null>(null);
  const [deletingReview, setDeletingReview] = useState<ReviewResponse | null>(null);

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      studentId: studentIdFilter.trim() || undefined,
      rating: ratingFilter ? Number(ratingFilter) : undefined,
      sentimentLabel: sentimentFilter || undefined,
      page,
      limit: 20,
    }),
    [search, studentIdFilter, ratingFilter, sentimentFilter, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useReviewsListQuery(queryParams);
  const { createReview, updateReview, deleteReview } = useReviewMutations();

  const reviews = data?.reviews ?? [];
  const summary = data?.summary ?? {
    totalReviews: 0,
    averageRating: 0,
    positifCount: 0,
    negatifCount: 0,
    unlabeledCount: 0,
  };
  const pagination = data?.pagination ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  const handleQuickSentiment = async (row: ReviewResponse, nextSentiment: ReviewSentimentType | null) => {
    await updateReview.mutateAsync({
      id: row.reviewId,
      payload: {
        sentimentLabel: nextSentiment,
      },
    });
  };

  const handleFormSubmit = async (values: ReviewFormValues) => {
    const sentiment = values.sentimentLabel === '' ? null : values.sentimentLabel;
    if (editingReview) {
      await updateReview.mutateAsync({
        id: editingReview.reviewId,
        payload: {
          rating: values.rating,
          reviewDate: values.reviewDate || undefined,
          reviewText: values.reviewText,
          sentimentLabel: sentiment,
          labelSource: values.labelSource || undefined,
        },
      });
    } else {
      await createReview.mutateAsync({
        studentId: values.studentId,
        rating: values.rating,
        reviewDate: values.reviewDate || undefined,
        reviewText: values.reviewText,
        sentimentLabel: sentiment ?? undefined,
        labelSource: values.labelSource || undefined,
      });
    }
    setFormOpen(false);
    setEditingReview(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingReview) return;
    await deleteReview.mutateAsync(deletingReview.reviewId);
    setDeletingReview(null);
  };

  const reviewColumns = useMemo<DataTableColumn<ReviewResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (row) => <span className="text-muted-foreground font-mono text-xs">{row.reviewId}</span>,
      },
      {
        key: 'student',
        header: 'Siswa',
        skeletonWidthClass: 'w-32',
        render: (row) => (
          <div>
            <div className="text-foreground font-medium">{row.studentName ?? row.studentId}</div>
            <div className="text-muted-foreground font-mono text-[11px]">{row.studentId}</div>
          </div>
        ),
      },
      {
        key: 'date',
        header: 'Tanggal',
        skeletonWidthClass: 'w-24',
        render: (row) => <span className="text-muted-foreground font-mono text-xs tabular-nums">{row.reviewDate}</span>,
      },
      {
        key: 'rating',
        header: 'Rating',
        skeletonWidthClass: 'w-16',
        render: (row) => (
          <span className="font-heading text-foreground inline-flex items-center gap-1 font-medium tabular-nums">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            {row.rating}
            /5
          </span>
        ),
      },
      {
        key: 'review',
        header: 'Ulasan',
        skeletonWidthClass: 'w-56',
        render: (row) => (
          <div className="max-w-md">
            <p className="text-foreground line-clamp-2 text-sm">{row.reviewText}</p>
            {row.labelSource && (
              <span className="text-muted-foreground mt-1 inline-block font-mono text-[11px]">
                Sumber: {row.labelSource}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'sentiment',
        header: 'Sentimen',
        skeletonWidthClass: 'w-28',
        render: (row) => (
          <Select
            disabled={!canWrite || updateReview.isPending}
            value={row.sentimentLabel ?? '__none__'}
            onValueChange={(value) => {
              void handleQuickSentiment(row, value === '__none__' ? null : (value as ReviewSentimentType));
            }}
          >
            <SelectTrigger
              size="sm"
              className={`h-8 w-[140px] rounded-full px-2.5 font-mono text-[11px] ${
                row.sentimentLabel === 'positif'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : row.sentimentLabel === 'negatif'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'border-border bg-muted/60 text-muted-foreground'
              }`}
            >
              <SelectValue placeholder="Belum Berlabel" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">Belum Berlabel</SelectItem>
              <SelectItem value="positif">Positif</SelectItem>
              <SelectItem value="negatif">Negatif</SelectItem>
            </SelectContent>
          </Select>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-20',
              render: (row: ReviewResponse) => (
                <div className="inline-flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg"
                    onClick={() => {
                      setEditingReview(row);
                      setFormOpen(true);
                    }}
                    title="Edit Ulasan"
                    aria-label="Edit Ulasan"
                  >
                    <Edit3 className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive size-8 rounded-lg"
                    onClick={() => setDeletingReview(row)}
                    title="Hapus Ulasan"
                    aria-label="Hapus Ulasan"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ),
            },
          ]
        : []),
    ],
    [canWrite, updateReview.isPending],
  );

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Operasional"
        title="Ulasan Siswa"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description="Kelola rating, komentar ulasan siswa, serta label sentimen positif dan negatif."
        stats={[
          {
            label: 'Total Ulasan',
            value: summary.totalReviews,
          },
          {
            label: 'Rata-rata Rating',
            value: `${summary.averageRating.toFixed(2)} ★`,
          },
          {
            label: 'Sentimen Positif',
            value: summary.positifCount,
            tone: 'success',
          },
          {
            label: 'Negatif / Belum Berlabel',
            value: `${summary.negatifCount} / ${summary.unlabeledCount}`,
            tone: summary.negatifCount > 0 ? 'danger' : 'default',
          },
        ]}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={isFetching ? 'size-4 animate-spin' : 'size-4'} />
              Muat Ulang
            </Button>
            {canWrite && (
              <Button
                type="button"
                size="sm"
                className="h-9 rounded-lg px-4"
                onClick={() => {
                  setEditingReview(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" />
                Tambah Ulasan
              </Button>
            )}
          </>
        }
      />

      <DataTable
        columns={reviewColumns}
        data={reviews}
        getRowKey={(row) => row.reviewId}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={isError ? getErrorMessage(error, 'Gagal memuat ulasan siswa.') : null}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada data ulasan siswa."
        toolbar={
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2.5">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Cari ID, siswa, isi ulasan..."
                className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
              />
              <input
                type="text"
                value={studentIdFilter}
                onChange={(e) => {
                  setPage(1);
                  setStudentIdFilter(e.target.value);
                }}
                placeholder="Filter ID Siswa..."
                className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
              />
              <Select
                value={ratingFilter || '__all__'}
                onValueChange={(value) => {
                  setPage(1);
                  setRatingFilter(value === '__all__' ? '' : value);
                }}
              >
                <SelectTrigger className="w-[150px] rounded-lg">
                  <SelectValue placeholder="Semua Rating" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Semua Rating</SelectItem>
                  {[5, 4, 3, 2, 1].map((ratingOption) => (
                    <SelectItem key={ratingOption} value={String(ratingOption)}>
                      {ratingOption} Bintang
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={sentimentFilter || '__all__'}
                onValueChange={(value) => {
                  setPage(1);
                  setSentimentFilter(value === '__all__' ? '' : (value as ReviewSentimentType));
                }}
              >
                <SelectTrigger className="w-[160px] rounded-lg">
                  <SelectValue placeholder="Semua Sentimen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Semua Sentimen</SelectItem>
                  <SelectItem value="positif">Positif</SelectItem>
                  <SelectItem value="negatif">Negatif</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(search || studentIdFilter || ratingFilter || sentimentFilter) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-lg px-3 text-xs"
                onClick={() => {
                  setPage(1);
                  setSearch('');
                  setStudentIdFilter('');
                  setRatingFilter('');
                  setSentimentFilter('');
                }}
              >
                Reset Filter
              </Button>
            )}
          </div>
        }
        footer={
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemLabel="ulasan"
            onPageChange={setPage}
            disabled={isLoading}
          />
        }
      />

      <ReviewFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingReview={editingReview}
        isSubmitting={createReview.isPending || updateReview.isPending}
        onSubmitValues={handleFormSubmit}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingReview)}
        onOpenChange={(open) => !open && setDeletingReview(null)}
        title="Hapus Ulasan Siswa"
        description={`Yakin ingin menghapus ulasan dari ${deletingReview?.studentName ?? deletingReview?.studentId ?? ''}?`}
        isDeleting={deleteReview.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default ReviewsPage;
