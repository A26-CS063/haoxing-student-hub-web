import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { programsService } from '@/services/programs/programsService';
import type {
  CreatePeriodPayload,
  CreateProgramPayload,
  CreateTeacherPayload,
  ProgramQueryParams,
  UpdatePeriodPayload,
  UpdateProgramPayload,
  UpdateTeacherPayload,
} from '@/types/program.types';

export function useProgramsListQuery(params: ProgramQueryParams) {
  return useQuery({
    queryKey: queryKeys.programs.list(params),
    queryFn: () => programsService.getAll(params),
  });
}

export function useTeachersListQuery() {
  return useQuery({
    queryKey: queryKeys.programs.teachers,
    queryFn: () => programsService.getTeachers(),
  });
}

export function usePeriodsListQuery() {
  return useQuery({
    queryKey: queryKeys.programs.periods,
    queryFn: () => programsService.getPeriods(),
  });
}

export function useProgramMutations() {
  const queryClient = useQueryClient();

  const createProgram = useMutation({
    mutationFn: (payload: CreateProgramPayload) => programsService.create(payload),
    onSuccess: (res) => {
      toast.success(`Program "${res.programName}" berhasil ditambahkan.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menambah program.')),
  });

  const updateProgram = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProgramPayload }) => programsService.update(id, payload),
    onSuccess: (res) => {
      toast.success(`Program "${res.programName}" berhasil diperbarui.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui program.')),
  });

  const deleteProgram = useMutation({
    mutationFn: (id: string) => programsService.delete(id),
    onSuccess: () => {
      toast.success('Program berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus program.')),
  });

  const createTeacher = useMutation({
    mutationFn: (payload: CreateTeacherPayload) => programsService.createTeacher(payload),
    onSuccess: (res) => {
      toast.success(`Pengajar "${res.name}" berhasil ditambahkan.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.teachers,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menambah pengajar.')),
  });

  const updateTeacher = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTeacherPayload }) =>
      programsService.updateTeacher(id, payload),
    onSuccess: (res) => {
      toast.success(`Pengajar "${res.name}" berhasil diperbarui.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.teachers,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui pengajar.')),
  });

  const deleteTeacher = useMutation({
    mutationFn: (id: string) => programsService.deleteTeacher(id),
    onSuccess: () => {
      toast.success('Pengajar berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.teachers,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus pengajar.')),
  });

  const createPeriod = useMutation({
    mutationFn: (payload: CreatePeriodPayload) => programsService.createPeriod(payload),
    onSuccess: (res) => {
      toast.success(`Periode "${res.month}" berhasil ditambahkan.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.periods,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menambah periode.')),
  });

  const updatePeriod = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdatePeriodPayload }) =>
      programsService.updatePeriod(id, payload),
    onSuccess: (res) => {
      toast.success(`Periode "${res.month}" berhasil diperbarui.`);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.periods,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui periode.')),
  });

  const deletePeriod = useMutation({
    mutationFn: (id: string) => programsService.deletePeriod(id),
    onSuccess: () => {
      toast.success('Periode berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.programs.periods,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus periode.')),
  });

  return {
    createProgram,
    updateProgram,
    deleteProgram,
    createTeacher,
    updateTeacher,
    deleteTeacher,
    createPeriod,
    updatePeriod,
    deletePeriod,
  };
}
