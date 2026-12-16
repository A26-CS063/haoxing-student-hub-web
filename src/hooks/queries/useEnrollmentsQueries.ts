import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { enrollmentsService, type CheckConflictParams } from '@/services/enrollments/enrollmentsService';
import type { CreateEnrollmentPayload, EnrollmentQueryParams } from '@/types/enrollment.types';

export function useEnrollmentsListQuery(params: EnrollmentQueryParams) {
  return useQuery({
    queryKey: queryKeys.enrollments.list(params),
    queryFn: () => enrollmentsService.getAll(params),
    placeholderData: keepPreviousData,
  });
}

export function useCheckEnrollmentConflictMutation() {
  return useMutation({
    mutationFn: (params: CheckConflictParams) => enrollmentsService.checkConflict(params),
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal mengecek konflik jadwal & kuota.'));
    },
  });
}

export function useCreateEnrollmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEnrollmentPayload) => enrollmentsService.create(payload),
    onSuccess: () => {
      toast.success('Pendaftaran kelas berhasil disimpan.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.enrollments.all,
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.classes.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal mendaftarkan siswa ke kelas.'));
    },
  });
}

export function useDeleteEnrollmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => enrollmentsService.delete(id),
    onSuccess: () => {
      toast.success('Pendaftaran kelas berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.enrollments.all,
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.classes.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal menghapus pendaftaran kelas.'));
    },
  });
}
