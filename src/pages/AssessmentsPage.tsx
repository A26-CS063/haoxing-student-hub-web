import React, { useMemo, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';

import { LevelRecommendation } from '@/components/ai/LevelRecommendation';
import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { useAssessmentMutations, useAssessmentsListQuery } from '@/hooks/queries/useAssessmentsQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import type { AiPredictionResult, AssessmentResponse, AssessmentTypeValue } from '@/types/assessment.types';

type ActiveSection = 'list' | 'rubric';

export const AssessmentsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();
  const [activeSection, setActiveSection] = useState<ActiveSection>('list');
  const [aiPreview, setAiPreview] = useState<AiPredictionResult | null>(null);
  const [deletingAssessment, setDeletingAssessment] = useState<AssessmentResponse | null>(null);
  const [validationTarget, setValidationTarget] = useState<AssessmentResponse | null>(null);

  const [search, setSearch] = useState('');
  const [assessmentType, setAssessmentType] = useState<AssessmentTypeValue | ''>('');
  const [isValidated, setIsValidated] = useState<'true' | 'false' | ''>('');
  const [page, setPage] = useState(1);

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      assessmentType: assessmentType || undefined,
      isValidated: isValidated || undefined,
      page,
      limit: 20,
    }),
    [search, assessmentType, isValidated, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useAssessmentsListQuery(queryParams);
  const { updateAssessment, deleteAssessment, predictLevel } = useAssessmentMutations();

  const assessments = data?.assessments ?? [];
  const summary = data?.summary ?? {
    total: 0,
    validatedCount: 0,
    pendingValidationCount: 0,
  };
  const pagination = data?.pagination ?? {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  const handleToggleValidation = (item: AssessmentResponse) => {
    setValidationTarget(item);
  };

  const handleConfirmValidationToggle = async () => {
    if (!validationTarget) return;
    await updateAssessment.mutateAsync({
      id: validationTarget.assessmentId,
      payload: {
        isValidated: !validationTarget.isValidated,
      },
    });
    setValidationTarget(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAssessment) return;
    await deleteAssessment.mutateAsync(deletingAssessment.assessmentId);
    setDeletingAssessment(null);
  };

  const handleQuickPredictSample = async () => {
    const res = await predictLevel.mutateAsync({
      requestedLevel: 'Shuo 3',
      pronunciationScore: 78,
      fluencyScore: 75,
      grammarScore: 72,
      vocabScore: 80,
      toneScore: 74,
      communicationScore: 79,
    });
    setAiPreview(res);
  };

  const assessmentColumns = useMemo<DataTableColumn<AssessmentResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (row) => <span className="text-muted-foreground font-mono text-xs">{row.assessmentId}</span>,
      },
      {
        key: 'student',
        header: 'Siswa',
        skeletonWidthClass: 'w-36',
        render: (row) => (
          <div>
            <div className="text-foreground font-medium">{row.studentName ?? row.studentId}</div>
            {row.studentCode && <div className="text-muted-foreground font-mono text-[11px]">{row.studentCode}</div>}
          </div>
        ),
      },
      {
        key: 'type',
        header: 'Jenis',
        skeletonWidthClass: 'w-28',
        render: (row) => (
          <StatusBadge tone="info" dot={false}>
            {row.assessmentType === 'pretest_wawancara' ? 'Pre-test' : 'Nilai Akhir'}
          </StatusBadge>
        ),
      },
      {
        key: 'requested',
        header: 'Diminta',
        skeletonWidthClass: 'w-16',
        render: (row) => <span className="font-mono text-xs">{row.requestedLevel}</span>,
      },
      {
        key: 'score',
        header: 'Skor Total',
        align: 'right',
        skeletonWidthClass: 'w-14',
        render: (row) => <span className="font-heading font-medium tabular-nums">{row.totalScore}</span>,
      },
      {
        key: 'ai',
        header: 'Saran AI',
        skeletonWidthClass: 'w-20',
        render: (row) => (
          <span className="text-muted-foreground font-mono text-xs">{row.modelSuggestedLevel ?? '-'}</span>
        ),
      },
      {
        key: 'laoshi',
        header: 'Final Laoshi',
        skeletonWidthClass: 'w-20',
        render: (row) => <span className="font-mono text-xs font-medium">{row.finalLaoshiLevel ?? '-'}</span>,
      },
      {
        key: 'validated',
        header: 'Validasi',
        skeletonWidthClass: 'w-24',
        render: (row) => (
          <StatusBadge tone={row.isValidated ? 'success' : 'warning'}>
            {row.isValidated ? 'Tervalidasi' : 'Belum'}
          </StatusBadge>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-28',
              render: (row: AssessmentResponse) => (
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    disabled={updateAssessment.isPending}
                    onClick={() => handleToggleValidation(row)}
                  >
                    {row.isValidated ? 'Batalkan' : 'Validasi'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive size-8 rounded-lg"
                    onClick={() => setDeletingAssessment(row)}
                    title="Hapus Penilaian"
                    aria-label="Hapus Penilaian"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ),
            },
          ]
        : []),
    ],
    [canWrite, updateAssessment.isPending],
  );

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Akademik & Siswa"
        title="Penilaian & Rekomendasi Level"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description="Pre-test wawancara, nilai akhir kelas, saran level AI, dan keputusan validasi Laoshi."
        stats={[
          {
            label: 'Total Penilaian',
            value: summary.total,
          },
          {
            label: 'Tervalidasi Laoshi',
            value: summary.validatedCount,
            tone: 'success',
          },
          {
            label: 'Menunggu Validasi',
            value: summary.pendingValidationCount,
            tone: summary.pendingValidationCount > 0 ? 'warning' : 'default',
          },
        ]}
        actions={
          <>
            <Button
              type="button"
              variant={activeSection === 'list' ? 'default' : 'outline'}
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => setActiveSection('list')}
            >
              Daftar Penilaian ({summary.total})
            </Button>
            {canWrite && (
              <Button
                type="button"
                variant={activeSection === 'rubric' ? 'default' : 'outline'}
                size="sm"
                className="h-9 rounded-lg px-3.5"
                onClick={() => setActiveSection('rubric')}
              >
                Rubrik Poin &amp; Saran AI
              </Button>
            )}
          </>
        }
      />

      {activeSection === 'list' && (
        <div className="space-y-5">
          {aiPreview && (
            <div className="bg-muted/40 space-y-1 rounded-xl border p-4 text-sm">
              <div className="font-semibold">
                Hasil Prediksi ({aiPreview.track.toUpperCase()}
                ): {aiPreview.modelSuggestedLevel} (Skor: {aiPreview.totalScore})
              </div>
              <div className="text-muted-foreground text-xs">
                Status: {aiPreview.aiStatus} — {aiPreview.aiMessage}
              </div>
            </div>
          )}

          <DataTable
            columns={assessmentColumns}
            data={assessments}
            getRowKey={(row) => row.assessmentId}
            isLoading={isLoading}
            isFetching={isFetching}
            isError={isError}
            errorMessage={isError ? getErrorMessage(error, 'Gagal memuat data penilaian.') : null}
            onRetry={() => void refetch()}
            emptyMessage="Belum ada data penilaian."
            toolbar={
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setPage(1);
                      setSearch(e.target.value);
                    }}
                    placeholder="Cari nama siswa, kode, level..."
                    className="bg-background h-9 w-full rounded-lg border px-3 text-sm"
                  />
                  <Select
                    value={assessmentType || '__all__'}
                    onValueChange={(value) => {
                      setPage(1);
                      setAssessmentType(value === '__all__' ? '' : (value as AssessmentTypeValue));
                    }}
                  >
                    <SelectTrigger className="w-full rounded-lg">
                      <SelectValue placeholder="Semua Jenis" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Semua Jenis</SelectItem>
                      <SelectItem value="pretest_wawancara">Pre-test Wawancara</SelectItem>
                      <SelectItem value="nilai_akhir_kelas">Nilai Akhir Kelas</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={isValidated || '__all__'}
                    onValueChange={(value) => {
                      setPage(1);
                      setIsValidated(value === '__all__' ? '' : (value as 'true' | 'false'));
                    }}
                  >
                    <SelectTrigger className="w-full rounded-lg">
                      <SelectValue placeholder="Semua Status Validasi" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">Semua Status Validasi</SelectItem>
                      <SelectItem value="true">Tervalidasi</SelectItem>
                      <SelectItem value="false">Belum Validasi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                </div>
              </div>
            }
            footer={
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                itemLabel="penilaian"
                onPageChange={setPage}
                disabled={isLoading}
              />
            }
          />
        </div>
      )}

      {activeSection === 'rubric' && canWrite && (
        <LevelRecommendation
          onSaved={() => {
            setPage(1);
            setActiveSection('list');
            void refetch();
          }}
        />
      )}

      <ConfirmDeleteDialog
        open={Boolean(deletingAssessment)}
        onOpenChange={(open) => !open && setDeletingAssessment(null)}
        title="Hapus Data Penilaian"
        description={`Yakin ingin menghapus penilaian untuk ${deletingAssessment?.studentName ?? deletingAssessment?.studentId ?? ''}?`}
        isDeleting={deleteAssessment.isPending}
        onConfirm={handleConfirmDelete}
      />

      <Dialog
        open={Boolean(validationTarget)}
        onOpenChange={(open) => !updateAssessment.isPending && !open && setValidationTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {validationTarget?.isValidated ? 'Batalkan Validasi Penilaian?' : 'Validasi Penilaian?'}
            </DialogTitle>
            <DialogDescription>
              {validationTarget?.isValidated ? (
                <>
                  Status validasi Laoshi untuk{' '}
                  <strong>{validationTarget?.studentName ?? validationTarget?.studentId ?? 'siswa ini'}</strong> akan
                  dikembalikan menjadi belum tervalidasi.
                </>
              ) : (
                <>
                  Penilaian untuk{' '}
                  <strong>{validationTarget?.studentName ?? validationTarget?.studentId ?? 'siswa ini'}</strong> akan
                  ditandai sebagai tervalidasi oleh Laoshi.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={updateAssessment.isPending}
              onClick={() => setValidationTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant={validationTarget?.isValidated ? 'destructive' : 'default'}
              className={
                validationTarget?.isValidated
                  ? undefined
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500'
              }
              disabled={updateAssessment.isPending}
              onClick={() => void handleConfirmValidationToggle()}
            >
              {updateAssessment.isPending
                ? 'Menyimpan...'
                : validationTarget?.isValidated
                  ? 'Ya, Batalkan Validasi'
                  : 'Ya, Validasi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AssessmentsPage;
