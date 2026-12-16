import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { studentsService } from '@/services/students/studentsService';
import type { CreateStudentPayload, StudentQuery, UpdateStudentPayload } from '@/types/student.type';

export function useStudentsListQuery(query: StudentQuery) {
  return useQuery({
    queryKey: queryKeys.students.list(query),
    queryFn: () => studentsService.getStudents(query),
    placeholderData: keepPreviousData,
  });
}

export function useStudentDetailQuery(id: string | null) {
  return useQuery({
    queryKey: queryKeys.students.detail(id ?? ''),
    queryFn: () => studentsService.getStudentById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateStudentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStudentPayload) => studentsService.createStudent(payload),
    onSuccess: (created) => {
      toast.success(`Siswa "${created.fullName}" berhasil ditambahkan.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.students.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal menambahkan siswa.'));
    },
  });
}

export function useUpdateStudentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStudentPayload }) =>
      studentsService.updateStudent(id, payload),
    onSuccess: (updated) => {
      toast.success(`Data siswa "${updated.fullName}" berhasil diperbarui.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.students.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal memperbarui data siswa.'));
    },
  });
}

export function useDeleteStudentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => studentsService.deleteStudent(id),
    onSuccess: () => {
      toast.success('Data siswa berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.students.all,
      });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Gagal menghapus data siswa.'));
    },
  });
}
