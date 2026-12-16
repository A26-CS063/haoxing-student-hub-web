import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { queryKeys } from '@/hooks/queries/queryKeys';
import { getErrorMessage } from '@/lib/api/apiError';
import { assessmentsService } from '@/services/assessments/assessmentsService';
import type {
  AssessmentQueryParams,
  CreateAssessmentPayload,
  PredictLevelPayload,
  PredictShuoPayload,
  RubricIndonesianScoresPayload,
  RubricScoresPayload,
  UpdateAssessmentPayload,
} from '@/types/assessment.types';

export function useAssessmentsListQuery(params: AssessmentQueryParams) {
  return useQuery({
    queryKey: queryKeys.assessments.list(params),
    queryFn: () => assessmentsService.getAll(params),
    placeholderData: keepPreviousData,
  });
}

export function useAssessmentMutations() {
  const queryClient = useQueryClient();

  const updateAssessment = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAssessmentPayload }) =>
      assessmentsService.update(id, payload),
    onSuccess: () => {
      toast.success('Status penilaian berhasil diperbarui.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.assessments.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal memperbarui penilaian.')),
  });

  const deleteAssessment = useMutation({
    mutationFn: (id: string) => assessmentsService.delete(id),
    onSuccess: () => {
      toast.success('Data penilaian berhasil dihapus.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.assessments.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menghapus penilaian.')),
  });

  const createAssessment = useMutation({
    mutationFn: (payload: CreateAssessmentPayload) => assessmentsService.create(payload),
    onSuccess: () => {
      toast.success('Penilaian berhasil disimpan.');
      void queryClient.invalidateQueries({
        queryKey: queryKeys.assessments.all,
      });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menyimpan penilaian.')),
  });

  const predictLevel = useMutation({
    mutationFn: (payload: PredictShuoPayload | PredictLevelPayload) => assessmentsService.predictLevel(payload),
    onError: (error) => toast.error(getErrorMessage(error, 'Gagal memanggil prediksi AI Shuo.')),
  });

  const predictHsk = useMutation({
    mutationFn: (payload: RubricScoresPayload | RubricIndonesianScoresPayload) =>
      assessmentsService.predictHsk(payload),
    onError: (error) => toast.error(getErrorMessage(error, 'Gagal memanggil prediksi AI HSK.')),
  });

  return {
    updateAssessment,
    deleteAssessment,
    createAssessment,
    predictLevel,
    predictHsk,
  };
}
