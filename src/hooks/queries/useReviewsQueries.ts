import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { reviewsService } from '@/services/reviews/reviewsService';
import type { CreateReviewPayload, ReviewQueryParams, UpdateReviewPayload } from '@/types/review.types';

export function useReviewsListQuery(params: ReviewQueryParams) {
  return useQuery({
    queryKey: queryKeys.reviews.list(params),
    queryFn: () => reviewsService.getAll(params),
    placeholderData: keepPreviousData,
  });
}

export function useReviewMutations() {
  const queryClient = useQueryClient();

  const createReview = useMutation({
    mutationFn: (payload: CreateReviewPayload) => reviewsService.create(payload),
    onSuccess: () => {
      toast.success('Ulasan siswa berhasil ditambahkan.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menambah ulasan.')),
  });

  const updateReview = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateReviewPayload }) => reviewsService.update(id, payload),
    onSuccess: () => {
      toast.success('Ulasan siswa berhasil diperbarui.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui ulasan.')),
  });

  const deleteReview = useMutation({
    mutationFn: (id: string) => reviewsService.delete(id),
    onSuccess: () => {
      toast.success('Ulasan siswa berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus ulasan.')),
  });

  return {
    createReview,
    updateReview,
    deleteReview,
  };
}
