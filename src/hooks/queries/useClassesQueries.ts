import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { classesService } from '@/services/classes/classesService';
import type { ClassQueryParams, CreateClassPayload, UpdateClassPayload } from '@/types/class.types';

export function useClassesListQuery(params: ClassQueryParams) {
  return useQuery({
    queryKey: queryKeys.classes.list(params),
    queryFn: () => classesService.getAll(params),
    placeholderData: keepPreviousData,
  });
}

export function useClassDetailQuery(id: string | null) {
  return useQuery({
    queryKey: queryKeys.classes.detail(id ?? ''),
    queryFn: () => classesService.getById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateClassMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateClassPayload) => classesService.create(payload),
    onSuccess: (created) => {
      toast.success(`Jadwal kelas ${created.groupName} berhasil ditambahkan.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.classes.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal menambah jadwal kelas.'));
    },
  });
}

export function useUpdateClassMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateClassPayload }) => classesService.update(id, payload),
    onSuccess: (updated) => {
      toast.success(`Jadwal kelas ${updated.groupName} berhasil diperbarui.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.classes.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal memperbarui jadwal kelas.'));
    },
  });
}

export function useDeleteClassMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => classesService.delete(id),
    onSuccess: () => {
      toast.success('Jadwal kelas berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.classes.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal menghapus jadwal kelas.'));
    },
  });
}
