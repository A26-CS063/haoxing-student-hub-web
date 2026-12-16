import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';

import { EnrollmentCreateDialog } from '@/components/enrollments/EnrollmentCreateDialog';
import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { useClassesListQuery } from '@/hooks/queries/useClassesQueries';
import {
  useCheckEnrollmentConflictMutation,
  useCreateEnrollmentMutation,
  useDeleteEnrollmentMutation,
  useEnrollmentsListQuery,
} from '@/hooks/queries/useEnrollmentsQueries';
import { useStudentsListQuery } from '@/hooks/queries/useStudentsQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import type { EnrollmentFormValues } from '@/schemas/enrollment.schema';
import type { EnrollmentCheckResult, EnrollmentRecord } from '@/types/enrollment.types';

export const EnrollmentsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [studentIdFilter, setStudentIdFilter] = useState('');
  const [classIdFilter, setClassIdFilter] = useState('');
  const [periodIdFilter, setPeriodIdFilter] = useState('');
  const [page, setPage] = useState(1);

  const [checkStudentId, setCheckStudentId] = useState('');
  const [checkClassId, setCheckClassId] = useState('');
  const [conflictResult, setConflictResult] = useState<EnrollmentCheckResult | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [deletingEnrollment, setDeletingEnrollment] = useState<EnrollmentRecord | null>(null);

  const queryParams = useMemo(
    () => ({
      studentId: studentIdFilter.trim() || undefined,
      classId: classIdFilter.trim() || undefined,
      periodId: periodIdFilter.trim() || undefined,
      page,
      limit: 20,
    }),
    [studentIdFilter, classIdFilter, periodIdFilter, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useEnrollmentsListQuery(queryParams);
  const studentsListQuery = useStudentsListQuery({ page: 1, pageSize: 100 });
  const classesListQuery = useClassesListQuery({ page: 1, limit: 100 });
  const checkConflictMutation = useCheckEnrollmentConflictMutation();
  const createMutation = useCreateEnrollmentMutation();
  const deleteMutation = useDeleteEnrollmentMutation();

  const enrollments = data?.enrollments ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: 20,
    totalItems: 0,
    totalPages: 1,
  };
  const conflictCheckedCount = enrollments.filter((e) => e.conflictChecked).length;
  const quotaVerifiedCount = enrollments.filter((e) => e.quotaVerified).length;

  const handleQuickCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkStudentId.trim() || !checkClassId.trim()) return;
    const res = await checkConflictMutation.mutateAsync({
      studentId: checkStudentId,
      classId: checkClassId,
    });
    setConflictResult(res);
  };

  const handleCreateSubmit = async (values: EnrollmentFormValues) => {
    await createMutation.mutateAsync(values);
    setCreateOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!deletingEnrollment) return;
    await deleteMutation.mutateAsync(deletingEnrollment.enrollmentId);
    setDeletingEnrollment(null);
  };

  const enrollmentColumns = useMemo<DataTableColumn<EnrollmentRecord>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (row) => <span className="text-muted-foreground font-mono text-xs">{row.enrollmentId}</span>,
      },
      {
        key: 'student',
        header: 'Siswa',
        skeletonWidthClass: 'w-36',
        render: (row) => (
          <div>
            <div className="text-foreground font-medium">{row.student?.fullName ?? row.studentId}</div>
            <div className="text-muted-foreground font-mono text-[11px]">
              {row.student?.studentCode ?? row.studentId}
            </div>
          </div>
        ),
      },
      {
        key: 'program',
        header: 'Program & Kelas',
        skeletonWidthClass: 'w-40',
        render: (row) => (
          <div>
            <div className="text-foreground font-medium">{row.classSchedule.program.programName}</div>
            <div className="text-muted-foreground text-xs">
              {row.classSchedule.groupName} ({row.classId})
            </div>
          </div>
        ),
      },
      {
        key: 'schedule',
        header: 'Jadwal & Pengajar',
        skeletonWidthClass: 'w-36',
        render: (row) => (
          <div>
            <div className="text-foreground font-mono text-xs">
              {row.classSchedule.startTime} – {row.classSchedule.endTime}
            </div>
            <div className="text-muted-foreground text-xs">
              {row.classSchedule.teacher?.name ?? '-'}
              {row.classSchedule.room ? ` · Ruang ${row.classSchedule.room}` : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'period',
        header: 'Periode',
        skeletonWidthClass: 'w-20',
        render: (row) => (
          <StatusBadge tone="info" dot={false}>
            {row.classSchedule.period.month}
          </StatusBadge>
        ),
      },
      {
        key: 'enrolledAt',
        header: 'Tanggal Daftar',
        skeletonWidthClass: 'w-24',
        render: (row) => <span className="text-muted-foreground font-mono text-xs">{row.enrolledAt.slice(0, 10)}</span>,
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-16',
              render: (row: EnrollmentRecord) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletingEnrollment(row)}
                  className="text-destructive hover:text-destructive h-8 rounded-lg px-2.5 text-xs"
                >
                  <Trash2 className="size-3.5" />
                  Hapus
                </Button>
              ),
            },
          ]
        : []),
    ],
    [canWrite],
  );

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Akademik & Siswa"
        title="Pendaftaran Kelas"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description="Penempatan kelas siswa, pengecekan bentrok jadwal & kuota, serta daftar enrollment aktif."
        stats={[
          {
            label: 'Total Pendaftaran (Filter)',
            value: pagination.totalItems,
          },
          {
            label: 'Jadwal Tercek (Halaman Ini)',
            value: conflictCheckedCount,
            tone: 'success',
          },
          {
            label: 'Kuota Terverifikasi (Halaman Ini)',
            value: quotaVerifiedCount,
            tone: 'success',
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
              <Button type="button" size="sm" className="h-9 rounded-lg px-4" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" />
                Tambah Pendaftaran
              </Button>
            )}
          </>
        }
      />

      <form onSubmit={(e) => void handleQuickCheck(e)} className="bg-card flex flex-col gap-3 border p-4">
        <div className="flex flex-col gap-1">
          <div className="text-foreground flex items-center gap-2 font-mono text-xs font-medium">
            <ShieldCheck className="text-primary size-4" />
            Cek Konflik Cepat
          </div>
          <p className="text-muted-foreground text-xs">
            Pilih siswa dan jadwal kelas untuk mengecek bentrok jam belajar serta sisa kuota sebelum mendaftarkan.
          </p>
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <Select
            value={checkStudentId || '__empty__'}
            onValueChange={(value) => setCheckStudentId(value === '__empty__' ? '' : value)}
          >
            <SelectTrigger className="w-full rounded-none sm:w-[260px]" aria-label="Pilih siswa untuk cek konflik">
              <SelectValue placeholder={studentsListQuery.isLoading ? 'Memuat daftar siswa...' : 'Pilih siswa...'} />
            </SelectTrigger>
            <SelectContent className="rounded-none">
              <SelectItem value="__empty__" disabled>
                Pilih siswa...
              </SelectItem>
              {(studentsListQuery.data?.items ?? []).map((student) => (
                <SelectItem key={student.studentId} value={student.studentId} className="rounded-none">
                  {student.fullName} ({student.studentCode || student.studentId})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={checkClassId || '__empty__'}
            onValueChange={(value) => setCheckClassId(value === '__empty__' ? '' : value)}
          >
            <SelectTrigger className="w-full rounded-none sm:w-[320px]" aria-label="Pilih kelas untuk cek konflik">
              <SelectValue
                placeholder={classesListQuery.isLoading ? 'Memuat daftar kelas...' : 'Pilih jadwal kelas...'}
              />
            </SelectTrigger>
            <SelectContent className="rounded-none">
              <SelectItem value="__empty__" disabled>
                Pilih jadwal kelas...
              </SelectItem>
              {(classesListQuery.data?.classes ?? []).map((classItem) => (
                <SelectItem key={classItem.classId} value={classItem.classId} className="rounded-none">
                  {classItem.program.programName} — {classItem.groupName} ({classItem.startTime}–{classItem.endTime} •
                  sisa {classItem.remainingQuota})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="h-9 rounded-none px-4"
            disabled={checkConflictMutation.isPending || !checkStudentId.trim() || !checkClassId.trim()}
          >
            {checkConflictMutation.isPending ? 'Mengecek...' : 'Cek Bentrok'}
          </Button>
        </div>
      </form>

      {conflictResult && (
        <div className="bg-muted/40 space-y-2 border p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-foreground font-medium">
              Status Kelayakan ({conflictResult.studentId} → {conflictResult.classId})
            </span>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-mono text-xs">
                Kuota: {conflictResult.enrolledCount}/{conflictResult.quotaMax} (Sisa: {conflictResult.remainingQuota})
              </span>
              <StatusBadge tone={conflictResult.eligible ? 'success' : 'danger'}>
                {conflictResult.eligible ? 'Eligible / Tersedia' : 'Ada Konflik / Penuh'}
              </StatusBadge>
            </div>
          </div>

          {conflictResult.conflicts.length > 0 && (
            <ul className="text-destructive list-disc space-y-1 pl-5 text-xs">
              {conflictResult.conflicts.map((c, idx) => (
                <li key={`${c.conflictingClassId}-${idx}`}>
                  [{c.conflictType}] {c.message} — {c.conflictingProgramName} ({c.conflictingTime})
                </li>
              ))}
            </ul>
          )}

          {conflictResult.warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-amber-700 dark:text-amber-400">
              {conflictResult.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <DataTable
        columns={enrollmentColumns}
        data={enrollments}
        getRowKey={(row) => row.enrollmentId}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={isError ? getErrorMessage(error, 'Gagal memuat pendaftaran kelas.') : null}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada data pendaftaran kelas."
        toolbar={
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2.5">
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
              <input
                type="text"
                value={classIdFilter}
                onChange={(e) => {
                  setPage(1);
                  setClassIdFilter(e.target.value);
                }}
                placeholder="Filter ID Kelas..."
                className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
              />
              <input
                type="text"
                value={periodIdFilter}
                onChange={(e) => {
                  setPage(1);
                  setPeriodIdFilter(e.target.value);
                }}
                placeholder="Filter ID Periode..."
                className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
              />
            </div>

            {(studentIdFilter || classIdFilter || periodIdFilter) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-lg px-3 text-xs"
                onClick={() => {
                  setPage(1);
                  setStudentIdFilter('');
                  setClassIdFilter('');
                  setPeriodIdFilter('');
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
            totalItems={pagination.totalItems}
            itemLabel="pendaftaran"
            onPageChange={setPage}
            disabled={isLoading}
          />
        }
      />

      <EnrollmentCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        isSubmitting={createMutation.isPending}
        onSubmitValues={handleCreateSubmit}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingEnrollment)}
        onOpenChange={(open) => !open && setDeletingEnrollment(null)}
        title="Hapus Pendaftaran Kelas"
        description={`Yakin ingin menghapus pendaftaran ${deletingEnrollment?.student?.fullName ?? deletingEnrollment?.studentId ?? ''} dari kelas ini?`}
        isDeleting={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default EnrollmentsPage;
