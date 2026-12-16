import React, { useMemo, useState } from 'react';
import { Edit3, Eye, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';

import { ClassDetailDialog, ClassFormDialog } from '@/components/classes/ClassDialogs';
import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import {
  useClassDetailQuery,
  useClassesListQuery,
  useCreateClassMutation,
  useDeleteClassMutation,
  useUpdateClassMutation,
} from '@/hooks/queries/useClassesQueries';
import { usePeriodsListQuery, useProgramsListQuery, useTeachersListQuery } from '@/hooks/queries/useProgramsQueries';
import { ApiClientError, getErrorMessage, type ApiConflictDetail } from '@/lib/api/apiError';
import type { ClassFormValues } from '@/schemas/class.schema';
import type { ClassScheduleSummary } from '@/types/class.types';

export const ClassesPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [search, setSearch] = useState('');
  const [periodIdFilter, setPeriodIdFilter] = useState('');
  const [programIdFilter, setProgramIdFilter] = useState('');
  const [teacherIdFilter, setTeacherIdFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassScheduleSummary | null>(null);
  const [formConflicts, setFormConflicts] = useState<ApiConflictDetail[] | undefined>(undefined);
  const [detailClassId, setDetailClassId] = useState<string | null>(null);
  const [deletingClass, setDeletingClass] = useState<ClassScheduleSummary | null>(null);

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      periodId: periodIdFilter.trim() || undefined,
      programId: programIdFilter.trim() || undefined,
      teacherId: teacherIdFilter.trim() || undefined,
      page,
      limit: 20,
    }),
    [search, periodIdFilter, programIdFilter, teacherIdFilter, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useClassesListQuery(queryParams);
  const periodsQuery = usePeriodsListQuery();
  const programsQuery = useProgramsListQuery({});
  const teachersQuery = useTeachersListQuery();
  const detailQuery = useClassDetailQuery(detailClassId);

  const createMutation = useCreateClassMutation();
  const updateMutation = useUpdateClassMutation();
  const deleteMutation = useDeleteClassMutation();

  const classes = data?.classes ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: 20,
    totalItems: 0,
    totalPages: 1,
  };

  const fullClassCount = classes.filter((c) => c.isFull).length;
  const totalEnrolledOnPage = classes.reduce((acc, c) => acc + c.enrolledCount, 0);

  const handleOpenCreate = () => {
    setEditingClass(null);
    setFormConflicts(undefined);
    setFormOpen(true);
  };

  const handleOpenEdit = (item: ClassScheduleSummary) => {
    setEditingClass(item);
    setFormConflicts(undefined);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: ClassFormValues) => {
    setFormConflicts(undefined);
    try {
      if (editingClass) {
        await updateMutation.mutateAsync({
          id: editingClass.classId,
          payload: {
            groupName: values.groupName,
            teacherId: values.teacherId,
            room: values.room,
            startTime: values.startTime,
            endTime: values.endTime,
            quotaMax: values.quotaMax ? Number(values.quotaMax) : undefined,
          },
        });
      } else {
        await createMutation.mutateAsync({
          periodId: values.periodId,
          programId: values.programId,
          groupName: values.groupName,
          teacherId: values.teacherId,
          room: values.room,
          startTime: values.startTime,
          endTime: values.endTime,
          quotaMax: values.quotaMax ? Number(values.quotaMax) : undefined,
        });
      }
      setFormOpen(false);
      setEditingClass(null);
    } catch (err: unknown) {
      if (err instanceof ApiClientError && err.conflicts) {
        setFormConflicts(err.conflicts);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingClass) return;
    await deleteMutation.mutateAsync(deletingClass.classId);
    setDeletingClass(null);
  };

  const classColumns = useMemo<DataTableColumn<ClassScheduleSummary>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (row) => <span className="text-muted-foreground font-mono text-xs">{row.classId}</span>,
      },
      {
        key: 'program',
        header: 'Program & Kelompok',
        skeletonWidthClass: 'w-40',
        render: (row) => (
          <div>
            <div className="text-foreground font-medium">{row.program.programName}</div>
            <div className="text-muted-foreground text-xs">
              {row.groupName} · {row.program.levelCode}
            </div>
          </div>
        ),
      },
      {
        key: 'period',
        header: 'Periode',
        skeletonWidthClass: 'w-24',
        render: (row) => (
          <div>
            <div className="text-foreground">{row.period.month}</div>
            <div className="text-muted-foreground font-mono text-[11px]">{row.periodId}</div>
          </div>
        ),
      },
      {
        key: 'schedule',
        header: 'Waktu & Ruang',
        skeletonWidthClass: 'w-28',
        render: (row) => (
          <div>
            <div className="text-foreground font-mono text-xs tabular-nums">
              {row.startTime} – {row.endTime}
            </div>
            <div className="text-muted-foreground text-xs">Ruang {row.room}</div>
          </div>
        ),
      },
      {
        key: 'teacher',
        header: 'Pengajar',
        skeletonWidthClass: 'w-32',
        render: (row) => (
          <div>
            <div className="text-foreground">{row.teacher.name}</div>
            <div className="text-muted-foreground text-xs">{row.teacher.specialization}</div>
          </div>
        ),
      },
      {
        key: 'quota',
        header: 'Kuota',
        skeletonWidthClass: 'w-24',
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <span className="text-foreground font-mono text-xs font-medium tabular-nums">
              {row.enrolledCount}/{row.quotaMax}
            </span>
            <StatusBadge tone={row.isFull ? 'danger' : 'success'}>
              {row.isFull ? 'Penuh' : `Sisa ${row.remainingQuota}`}
            </StatusBadge>
          </div>
        ),
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        skeletonWidthClass: 'w-24',
        render: (row) => (
          <div className="flex justify-end gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8 rounded-none"
              onClick={() => setDetailClassId(row.classId)}
              title="Detail & Siswa Terdaftar"
              aria-label="Detail & Siswa Terdaftar"
            >
              <Eye className="size-3.5" />
            </Button>
            {canWrite && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-none"
                  onClick={() => handleOpenEdit(row)}
                  title="Edit Kelas"
                  aria-label="Edit Kelas"
                >
                  <Edit3 className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={row.enrolledCount > 0}
                  className="text-destructive hover:text-destructive size-8 rounded-none"
                  onClick={() => setDeletingClass(row)}
                  title={
                    row.enrolledCount > 0
                      ? 'Tidak dapat dihapus karena masih ada siswa terdaftar'
                      : 'Hapus Kelas'
                  }
                  aria-label={
                    row.enrolledCount > 0
                      ? 'Tidak dapat dihapus karena masih ada siswa terdaftar'
                      : 'Hapus Kelas'
                  }
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </>
            )}
          </div>
        ),
      },
    ],
    [canWrite],
  );

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Akademik & Siswa"
        title="Jadwal Kelas"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description="Kelola jadwal kelas per periode, pengajar, ruang, kuota siswa, dan deteksi bentrok waktu."
        stats={[
          {
            label: 'Total Jadwal (Filter)',
            value: pagination.totalItems,
          },
          {
            label: 'Terdaftar (Halaman Ini)',
            value: totalEnrolledOnPage,
            tone: 'success',
          },
          {
            label: 'Kelas Penuh (Halaman Ini)',
            value: fullClassCount,
            tone: fullClassCount > 0 ? 'danger' : 'default',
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
              <Button type="button" size="sm" className="h-9 rounded-lg px-4" onClick={handleOpenCreate}>
                <Plus className="size-4" />
                Tambah Kelas
              </Button>
            )}
          </>
        }
      />

      <DataTable
        columns={classColumns}
        data={classes}
        getRowKey={(row) => row.classId}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={isError ? getErrorMessage(error, 'Gagal memuat jadwal kelas.') : null}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada jadwal kelas yang cocok."
        toolbar={
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                  placeholder="Cari nama kelas, kelompok, ruang..."
                  className="bg-background text-foreground h-9 w-full rounded-none border py-1.5 pr-3 pl-9 text-sm"
                />
              </div>

              <Select
                value={periodIdFilter || '__all__'}
                onValueChange={(value) => {
                  setPage(1);
                  setPeriodIdFilter(value === '__all__' ? '' : value);
                }}
              >
                <SelectTrigger className="w-[170px] rounded-none" aria-label="Filter periode">
                  <SelectValue placeholder="Semua Periode" />
                </SelectTrigger>
                <SelectContent className="rounded-none">
                  <SelectItem value="__all__" className="rounded-none">
                    Semua Periode
                  </SelectItem>
                  {(periodsQuery.data ?? []).map((period) => (
                    <SelectItem key={period.periodId} value={period.periodId} className="rounded-none">
                      {period.month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={programIdFilter || '__all__'}
                onValueChange={(value) => {
                  setPage(1);
                  setProgramIdFilter(value === '__all__' ? '' : value);
                }}
              >
                <SelectTrigger className="w-[190px] rounded-none" aria-label="Filter program">
                  <SelectValue placeholder="Semua Program" />
                </SelectTrigger>
                <SelectContent className="rounded-none">
                  <SelectItem value="__all__" className="rounded-none">
                    Semua Program
                  </SelectItem>
                  {(programsQuery.data ?? []).map((program) => (
                    <SelectItem key={program.programId} value={program.programId} className="rounded-none">
                      {program.programName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={teacherIdFilter || '__all__'}
                onValueChange={(value) => {
                  setPage(1);
                  setTeacherIdFilter(value === '__all__' ? '' : value);
                }}
              >
                <SelectTrigger className="w-[180px] rounded-none" aria-label="Filter pengajar">
                  <SelectValue placeholder="Semua Pengajar" />
                </SelectTrigger>
                <SelectContent className="rounded-none">
                  <SelectItem value="__all__" className="rounded-none">
                    Semua Pengajar
                  </SelectItem>
                  {(teachersQuery.data ?? []).map((teacher) => (
                    <SelectItem key={teacher.teacherId} value={teacher.teacherId} className="rounded-none">
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {(search || periodIdFilter || programIdFilter || teacherIdFilter) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-none px-3 text-xs"
                onClick={() => {
                  setPage(1);
                  setSearch('');
                  setPeriodIdFilter('');
                  setProgramIdFilter('');
                  setTeacherIdFilter('');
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
            itemLabel="kelas"
            onPageChange={setPage}
            disabled={isLoading}
          />
        }
      />

      <ClassFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingClass={editingClass}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        conflicts={formConflicts}
        onSubmitValues={handleSubmitForm}
      />

      <ClassDetailDialog
        open={Boolean(detailClassId)}
        onOpenChange={(open) => !open && setDetailClassId(null)}
        detail={detailQuery.data ?? null}
        isLoading={detailQuery.isLoading}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingClass)}
        onOpenChange={(open) => !open && setDeletingClass(null)}
        title="Hapus Jadwal Kelas"
        description={`Yakin ingin menghapus kelas ${deletingClass?.program.programName ?? ''} (${deletingClass?.groupName ?? ''})?`}
        isDeleting={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default ClassesPage;
