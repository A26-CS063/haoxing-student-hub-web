import React, { useMemo, useState } from 'react';
import { Edit3, Plus, RefreshCw, Trash2 } from 'lucide-react';

import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { PeriodFormDialog, ProgramFormDialog, TeacherFormDialog } from '@/components/programs/ProgramDialogs';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import {
  usePeriodsListQuery,
  useProgramMutations,
  useProgramsListQuery,
  useTeachersListQuery,
} from '@/hooks/queries/useProgramsQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import type { PeriodFormValues, ProgramFormValues, TeacherFormValues } from '@/schemas/program.schema';
import type { PeriodResponse, ProgramResponse, TeacherResponse } from '@/types/program.types';

type ProgramSection = 'programs' | 'teachers' | 'periods';

function formatRupiah(value: string | number | null | undefined): string {
  const num = typeof value === 'number' ? value : Number(value ?? 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

function formatDateOnly(isoOrDate: string): string {
  return String(isoOrDate ?? '').slice(0, 10);
}

export const ProgramsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();
  const [activeSection, setActiveSection] = useState<ProgramSection>('programs');

  const [search, setSearch] = useState('');
  const [programTypeFilter, setProgramTypeFilter] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<'' | 'true' | 'false'>('');
  const [requiresPretestFilter, setRequiresPretestFilter] = useState<'' | 'true' | 'false'>('');

  const [programDialogOpen, setProgramDialogOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<ProgramResponse | null>(null);

  const [teacherDialogOpen, setTeacherDialogOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherResponse | null>(null);

  const [periodDialogOpen, setPeriodDialogOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<PeriodResponse | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<
    | {
        kind: 'program';
        item: ProgramResponse;
      }
    | {
        kind: 'teacher';
        item: TeacherResponse;
      }
    | {
        kind: 'period';
        item: PeriodResponse;
      }
    | null
  >(null);

  const programQueryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      programType: programTypeFilter.trim() || undefined,
      isActive: isActiveFilter || undefined,
      requiresPretest: requiresPretestFilter || undefined,
    }),
    [search, programTypeFilter, isActiveFilter, requiresPretestFilter],
  );

  const programsQuery = useProgramsListQuery(programQueryParams);
  const teachersQuery = useTeachersListQuery();
  const periodsQuery = usePeriodsListQuery();
  const mutations = useProgramMutations();

  const programs = programsQuery.data ?? [];
  const teachers = teachersQuery.data ?? [];
  const periods = periodsQuery.data ?? [];
  const activeProgramsCount = programs.filter((p) => p.isActive).length;

  const handleSubmitProgram = async (values: ProgramFormValues) => {
    const payload = {
      ...values,
      requiredHskCert: values.requiredHskCert || undefined,
      packageComponents: values.packageComponents || undefined,
    };
    if (editingProgram) {
      await mutations.updateProgram.mutateAsync({
        id: editingProgram.programId,
        payload,
      });
    } else {
      await mutations.createProgram.mutateAsync(payload);
    }
    setProgramDialogOpen(false);
    setEditingProgram(null);
  };

  const handleSubmitTeacher = async (values: TeacherFormValues) => {
    if (editingTeacher) {
      await mutations.updateTeacher.mutateAsync({
        id: editingTeacher.teacherId,
        payload: values,
      });
    } else {
      await mutations.createTeacher.mutateAsync(values);
    }
    setTeacherDialogOpen(false);
    setEditingTeacher(null);
  };

  const handleSubmitPeriod = async (values: PeriodFormValues) => {
    if (editingPeriod) {
      await mutations.updatePeriod.mutateAsync({
        id: editingPeriod.periodId,
        payload: {
          month: values.month,
          startDate: values.startDate,
          endDate: values.endDate,
          dpDeadline: values.dpDeadline,
        },
      });
    } else {
      await mutations.createPeriod.mutateAsync({
        ...values,
        periodId: values.periodId || undefined,
      });
    }
    setPeriodDialogOpen(false);
    setEditingPeriod(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'program') {
      await mutations.deleteProgram.mutateAsync(deleteTarget.item.programId);
    } else if (deleteTarget.kind === 'teacher') {
      await mutations.deleteTeacher.mutateAsync(deleteTarget.item.teacherId);
    } else {
      await mutations.deletePeriod.mutateAsync(deleteTarget.item.periodId);
    }
    setDeleteTarget(null);
  };

  const programColumns = useMemo<DataTableColumn<ProgramResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (prog) => <span className="text-muted-foreground font-mono text-xs">{prog.programId}</span>,
      },
      {
        key: 'name',
        header: 'Program & Level',
        skeletonWidthClass: 'w-40',
        render: (prog) => (
          <div>
            <div className="text-foreground font-medium">{prog.programName}</div>
            <div className="text-muted-foreground text-xs">
              Level: {prog.levelCode}
              {prog.requiresPretest ? ' · Wajib Pre-test' : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'type',
        header: 'Tipe & Mode',
        skeletonWidthClass: 'w-28',
        render: (prog) => (
          <div>
            <div className="text-foreground">{prog.programType}</div>
            <div className="text-muted-foreground text-xs">{prog.availableModes}</div>
          </div>
        ),
      },
      {
        key: 'price',
        header: 'Biaya',
        align: 'right',
        skeletonWidthClass: 'w-24',
        render: (prog) => (
          <span className="font-heading text-foreground font-medium tabular-nums">{formatRupiah(prog.priceIdr)}</span>
        ),
      },
      {
        key: 'quota',
        header: 'Kuota / Sesi',
        skeletonWidthClass: 'w-28',
        render: (prog) => (
          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            Kuota {prog.defaultQuota} · {prog.sessionCount} sesi
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        skeletonWidthClass: 'w-20',
        render: (prog) => (
          <StatusBadge tone={prog.isActive ? 'success' : 'neutral'}>{prog.isActive ? 'Aktif' : 'Nonaktif'}</StatusBadge>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-20',
              render: (prog: ProgramResponse) => (
                <div className="inline-flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg"
                    onClick={() => {
                      setEditingProgram(prog);
                      setProgramDialogOpen(true);
                    }}
                    title="Edit Program"
                    aria-label="Edit Program"
                  >
                    <Edit3 className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive size-8 rounded-lg"
                    onClick={() =>
                      setDeleteTarget({
                        kind: 'program',
                        item: prog,
                      })
                    }
                    title="Hapus Program"
                    aria-label="Hapus Program"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ),
            },
          ]
        : []),
    ],
    [canWrite],
  );

  const teacherColumns = useMemo<DataTableColumn<TeacherResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (t) => <span className="text-muted-foreground font-mono text-xs">{t.teacherId}</span>,
      },
      {
        key: 'name',
        header: 'Nama Pengajar',
        skeletonWidthClass: 'w-36',
        render: (t) => <span className="text-foreground font-medium">{t.name}</span>,
      },
      {
        key: 'specialization',
        header: 'Spesialisasi',
        skeletonWidthClass: 'w-44',
        render: (t) => <span className="text-muted-foreground">{t.specialization}</span>,
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-20',
              render: (t: TeacherResponse) => (
                <div className="inline-flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg"
                    onClick={() => {
                      setEditingTeacher(t);
                      setTeacherDialogOpen(true);
                    }}
                    title="Edit Pengajar"
                    aria-label="Edit Pengajar"
                  >
                    <Edit3 className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive size-8 rounded-lg"
                    onClick={() =>
                      setDeleteTarget({
                        kind: 'teacher',
                        item: t,
                      })
                    }
                    title="Hapus Pengajar"
                    aria-label="Hapus Pengajar"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ),
            },
          ]
        : []),
    ],
    [canWrite],
  );

  const periodColumns = useMemo<DataTableColumn<PeriodResponse>[]>(
    () => [
      {
        key: 'id',
        header: 'ID',
        skeletonWidthClass: 'w-20',
        render: (per) => <span className="text-muted-foreground font-mono text-xs">{per.periodId}</span>,
      },
      {
        key: 'month',
        header: 'Bulan',
        skeletonWidthClass: 'w-24',
        render: (per) => (
          <StatusBadge tone="info" dot={false}>
            {per.month}
          </StatusBadge>
        ),
      },
      {
        key: 'start',
        header: 'Tanggal Mulai',
        skeletonWidthClass: 'w-24',
        render: (per) => (
          <span className="text-muted-foreground font-mono text-xs tabular-nums">{formatDateOnly(per.startDate)}</span>
        ),
      },
      {
        key: 'end',
        header: 'Tanggal Selesai',
        skeletonWidthClass: 'w-24',
        render: (per) => (
          <span className="text-muted-foreground font-mono text-xs tabular-nums">{formatDateOnly(per.endDate)}</span>
        ),
      },
      {
        key: 'dp',
        header: 'Batas DP',
        skeletonWidthClass: 'w-24',
        render: (per) => (
          <span className="text-muted-foreground font-mono text-xs tabular-nums">{formatDateOnly(per.dpDeadline)}</span>
        ),
      },
      ...(canWrite
        ? [
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              skeletonWidthClass: 'w-20',
              render: (per: PeriodResponse) => (
                <div className="inline-flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg"
                    onClick={() => {
                      setEditingPeriod(per);
                      setPeriodDialogOpen(true);
                    }}
                    title="Edit Periode"
                    aria-label="Edit Periode"
                  >
                    <Edit3 className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive size-8 rounded-lg"
                    onClick={() =>
                      setDeleteTarget({
                        kind: 'period',
                        item: per,
                      })
                    }
                    title="Hapus Periode"
                    aria-label="Hapus Periode"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ),
            },
          ]
        : []),
    ],
    [canWrite],
  );

  const isDeletingAny =
    mutations.deleteProgram.isPending || mutations.deleteTeacher.isPending || mutations.deletePeriod.isPending;

  return (
    <div className="w-full space-y-6">
      <PortalPageHeader
        tag="Akademik & Siswa"
        title="Program, Pengajar & Periode"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description="Kelola katalog program kursus, data pengajar (Laoshi), dan periode kelas bulanan."
        stats={[
          {
            label: 'Total Program',
            value: programs.length,
          },
          {
            label: 'Program Aktif',
            value: activeProgramsCount,
            tone: 'success',
          },
          {
            label: 'Jumlah Pengajar',
            value: teachers.length,
          },
          {
            label: 'Jumlah Periode',
            value: periods.length,
          },
        ]}
        actions={
          <>
            <Button
              type="button"
              variant={activeSection === 'programs' ? 'default' : 'outline'}
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => setActiveSection('programs')}
            >
              Program ({programs.length})
            </Button>
            <Button
              type="button"
              variant={activeSection === 'teachers' ? 'default' : 'outline'}
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => setActiveSection('teachers')}
            >
              Pengajar ({teachers.length})
            </Button>
            <Button
              type="button"
              variant={activeSection === 'periods' ? 'default' : 'outline'}
              size="sm"
              className="h-9 rounded-lg px-3.5"
              onClick={() => setActiveSection('periods')}
            >
              Periode ({periods.length})
            </Button>
          </>
        }
      />

      {activeSection === 'programs' && (
        <DataTable
          columns={programColumns}
          data={programs}
          getRowKey={(prog) => prog.programId}
          isLoading={programsQuery.isLoading}
          isFetching={programsQuery.isFetching}
          isError={programsQuery.isError}
          errorMessage={
            programsQuery.isError ? getErrorMessage(programsQuery.error, 'Gagal memuat data program.') : null
          }
          onRetry={() => void programsQuery.refetch()}
          emptyMessage="Belum ada data program."
          toolbar={
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-wrap gap-2.5">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, kode level, ID..."
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
                />
                <input
                  type="text"
                  value={programTypeFilter}
                  onChange={(e) => setProgramTypeFilter(e.target.value)}
                  placeholder="Tipe program (cth: reguler)"
                  className="bg-background text-foreground h-9 rounded-lg border px-3 text-sm"
                />
                <Select
                  value={isActiveFilter || '__all__'}
                  onValueChange={(value) => setIsActiveFilter(value === '__all__' ? '' : (value as 'true' | 'false'))}
                >
                  <SelectTrigger className="w-[150px] rounded-lg">
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Status</SelectItem>
                    <SelectItem value="true">Aktif</SelectItem>
                    <SelectItem value="false">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={requiresPretestFilter || '__all__'}
                  onValueChange={(value) =>
                    setRequiresPretestFilter(value === '__all__' ? '' : (value as 'true' | 'false'))
                  }
                >
                  <SelectTrigger className="w-[170px] rounded-lg">
                    <SelectValue placeholder="Semua Pre-test" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Semua Pre-test</SelectItem>
                    <SelectItem value="true">Wajib Pre-test</SelectItem>
                    <SelectItem value="false">Tanpa Pre-test</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-wrap gap-2">
                {canWrite && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 rounded-lg px-4"
                    onClick={() => {
                      setEditingProgram(null);
                      setProgramDialogOpen(true);
                    }}
                  >
                    <Plus className="size-4" />
                    Tambah Program
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg px-3.5"
                  onClick={() => void programsQuery.refetch()}
                  disabled={programsQuery.isFetching}
                >
                  <RefreshCw className={programsQuery.isFetching ? 'size-4 animate-spin' : 'size-4'} />
                  Muat Ulang
                </Button>
              </div>
            </div>
          }
        />
      )}

      {activeSection === 'teachers' && (
        <DataTable
          columns={teacherColumns}
          data={teachers}
          getRowKey={(t) => t.teacherId}
          isLoading={teachersQuery.isLoading}
          isFetching={teachersQuery.isFetching}
          isError={teachersQuery.isError}
          errorMessage={
            teachersQuery.isError ? getErrorMessage(teachersQuery.error, 'Gagal memuat data pengajar.') : null
          }
          onRetry={() => void teachersQuery.refetch()}
          emptyMessage="Belum ada data pengajar."
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-heading text-foreground text-sm font-medium">
                Daftar Pengajar / Laoshi ({teachers.length})
              </div>
              <div className="flex gap-2">
                {canWrite && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 rounded-lg px-4"
                    onClick={() => {
                      setEditingTeacher(null);
                      setTeacherDialogOpen(true);
                    }}
                  >
                    <Plus className="size-4" />
                    Tambah Pengajar
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg px-3.5"
                  onClick={() => void teachersQuery.refetch()}
                  disabled={teachersQuery.isFetching}
                >
                  <RefreshCw className={teachersQuery.isFetching ? 'size-4 animate-spin' : 'size-4'} />
                  Muat Ulang
                </Button>
              </div>
            </div>
          }
        />
      )}

      {activeSection === 'periods' && (
        <DataTable
          columns={periodColumns}
          data={periods}
          getRowKey={(per) => per.periodId}
          isLoading={periodsQuery.isLoading}
          isFetching={periodsQuery.isFetching}
          isError={periodsQuery.isError}
          errorMessage={periodsQuery.isError ? getErrorMessage(periodsQuery.error, 'Gagal memuat data periode.') : null}
          onRetry={() => void periodsQuery.refetch()}
          emptyMessage="Belum ada data periode."
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-heading text-foreground text-sm font-medium">
                Daftar Periode Kelas ({periods.length})
              </div>
              <div className="flex gap-2">
                {canWrite && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 rounded-lg px-4"
                    onClick={() => {
                      setEditingPeriod(null);
                      setPeriodDialogOpen(true);
                    }}
                  >
                    <Plus className="size-4" />
                    Tambah Periode
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg px-3.5"
                  onClick={() => void periodsQuery.refetch()}
                  disabled={periodsQuery.isFetching}
                >
                  <RefreshCw className={periodsQuery.isFetching ? 'size-4 animate-spin' : 'size-4'} />
                  Muat Ulang
                </Button>
              </div>
            </div>
          }
        />
      )}

      <ProgramFormDialog
        open={programDialogOpen}
        onOpenChange={setProgramDialogOpen}
        editingProgram={editingProgram}
        isSubmitting={mutations.createProgram.isPending || mutations.updateProgram.isPending}
        onSubmitValues={handleSubmitProgram}
      />

      <TeacherFormDialog
        open={teacherDialogOpen}
        onOpenChange={setTeacherDialogOpen}
        editingTeacher={editingTeacher}
        isSubmitting={mutations.createTeacher.isPending || mutations.updateTeacher.isPending}
        onSubmitValues={handleSubmitTeacher}
      />

      <PeriodFormDialog
        open={periodDialogOpen}
        onOpenChange={setPeriodDialogOpen}
        editingPeriod={editingPeriod}
        isSubmitting={mutations.createPeriod.isPending || mutations.updatePeriod.isPending}
        onSubmitValues={handleSubmitPeriod}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={
          deleteTarget?.kind === 'program'
            ? 'Hapus Program'
            : deleteTarget?.kind === 'teacher'
              ? 'Hapus Pengajar'
              : 'Hapus Periode'
        }
        description="Yakin ingin menghapus data ini? Data yang masih dipakai oleh kelas atau pendaftaran tidak dapat dihapus."
        isDeleting={isDeletingAny}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default ProgramsPage;
