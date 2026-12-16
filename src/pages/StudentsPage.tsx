import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';

import { ConfirmDeleteDialog } from '@/components/portal/ConfirmDeleteDialog';
import { DataTable, type DataTableColumn } from '@/components/portal/DataTable';
import { Pagination } from '@/components/portal/Pagination';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';
import { StatusBadge, type StatusTone } from '@/components/portal/StatusBadge';
import { StudentDetailDialog, StudentFormDialog } from '@/components/students/StudentDialogs';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import {
  useCreateStudentMutation,
  useDeleteStudentMutation,
  useStudentDetailQuery,
  useStudentsListQuery,
  useUpdateStudentMutation,
} from '@/hooks/queries/useStudentsQueries';
import { getErrorMessage } from '@/lib/api/apiError';
import type { StudentFormValues } from '@/schemas/student.schema';
import { STUDENT_STATUSES, STUDENT_STATUS_LABEL, type Student, type StudentStatus } from '@/types/student.type';

const STUDENT_STATUS_TONE: Record<StudentStatus, StatusTone> = {
  calon: 'warning',
  terdaftar: 'info',
  aktif: 'success',
  selesai: 'neutral',
  batal: 'danger',
};

export const StudentsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StudentStatus | ''>('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      includeArchived,
      page,
      pageSize: 20,
    }),
    [search, statusFilter, includeArchived, page],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useStudentsListQuery(queryParams);
  const detailQuery = useStudentDetailQuery(detailId);

  const createMutation = useCreateStudentMutation();
  const updateMutation = useUpdateStudentMutation();
  const deleteMutation = useDeleteStudentMutation();

  const students = data?.items ?? [];
  const totalItems = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const summary = data?.summary ?? {
    total: 0,
    calon: 0,
    terdaftar: 0,
    aktif: 0,
    selesai: 0,
    batal: 0,
  };

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: StudentFormValues) => {
    const basePayload = {
      fullName: values.fullName,
      phone: values.phone,
      city: values.city || undefined,
      age: values.age ? Number(values.age) : undefined,
      highestHskCert: values.highestHskCert || undefined,
      recommendedHsk: values.recommendedHsk || undefined,
      status: values.status,
      hasPretest: values.hasPretest,
      notes: values.notes || undefined,
    };

    if (editingStudent) {
      const targetId = editingStudent.studentId || editingStudent.id;
      await updateMutation.mutateAsync({
        id: targetId,
        payload: {
          ...basePayload,
          isArchived: values.isArchived,
        },
      });
    } else {
      await createMutation.mutateAsync(basePayload);
    }
    setFormOpen(false);
    setEditingStudent(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return;
    await deleteMutation.mutateAsync(deletingStudent.studentId || deletingStudent.id);
    setDeletingStudent(null);
  };

  const studentColumns = useMemo<DataTableColumn<Student>[]>(
    () => [
      {
        key: 'id',
        header: 'ID / Kode Siswa',
        skeletonWidthClass: 'w-28',
        render: (student) => (
          <div className="font-mono text-xs">
            <div className="text-foreground font-medium">{student.studentId || student.id || '-'}</div>
            <div className="text-muted-foreground text-[11px]">Kode: {student.studentCode || '-'}</div>
          </div>
        ),
      },
      {
        key: 'fullName',
        header: 'Nama Siswa',
        skeletonWidthClass: 'w-36',
        render: (student) => (
          <div>
            <div className="text-foreground font-medium">{student.fullName}</div>
            {student.isArchived && <span className="text-muted-foreground font-mono text-[11px]">Diarsipkan</span>}
          </div>
        ),
      },
      {
        key: 'program',
        header: 'Program / Level',
        skeletonWidthClass: 'w-32',
        render: (student) => (
          <div className="text-xs">
            <div className="text-foreground">{student.program || '-'}</div>
            <div className="text-muted-foreground">Level: {student.level ?? '-'}</div>
          </div>
        ),
      },
      {
        key: 'phone',
        header: 'Telepon',
        skeletonWidthClass: 'w-28',
        render: (student) => <span className="text-muted-foreground font-mono text-xs">{student.phone || '-'}</span>,
      },
      {
        key: 'status',
        header: 'Status',
        skeletonWidthClass: 'w-20',
        render: (student) => (
          <StatusBadge tone={STUDENT_STATUS_TONE[student.status] ?? 'neutral'}>
            {STUDENT_STATUS_LABEL[student.status]}
          </StatusBadge>
        ),
      },
      {
        key: 'actions',
        header: 'Pilih Aksi',
        align: 'right',
        skeletonWidthClass: 'w-36',
        render: (student) => (
          <div className="flex justify-end gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-lg px-2.5 text-xs"
              onClick={() => setDetailId(student.studentId || student.id)}
            >
              <Eye className="size-3.5" />
              Detail
            </Button>
            {canWrite && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg px-2.5 text-xs"
                  onClick={() => handleOpenEdit(student)}
                >
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletingStudent(student)}
                  className="text-destructive hover:text-destructive h-8 rounded-lg px-2.5 text-xs"
                >
                  <Trash2 className="size-3.5" />
                  Hapus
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
        title="Manajemen Data Siswa"
        badge={isOwner ? 'Mode Pantauan' : undefined}
        description={
          canWrite
            ? 'Kelola data profil, status, dan arsip siswa yang terhubung ke database.'
            : 'Pantau profil, status akademik, dan riwayat kelas siswa (akses baca saja).'
        }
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
                Tambah Siswa
              </Button>
            )}
          </>
        }
      />

      <div className="bg-card grid grid-cols-2 divide-x divide-y overflow-hidden border sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {[
          {
            label: 'Total',
            value: summary.total,
            tone: 'text-foreground',
          },
          {
            label: 'Calon',
            value: summary.calon,
            tone: 'text-amber-700 dark:text-amber-400',
          },
          {
            label: 'Terdaftar',
            value: summary.terdaftar,
            tone: 'text-sky-700 dark:text-sky-400',
          },
          {
            label: 'Aktif',
            value: summary.aktif,
            tone: 'text-emerald-700 dark:text-emerald-400',
          },
          {
            label: 'Selesai',
            value: summary.selesai,
            tone: 'text-muted-foreground',
          },
          {
            label: 'Batal',
            value: summary.batal,
            tone: 'text-rose-700 dark:text-rose-400',
          },
        ].map((item) => (
          <div key={item.label} className="flex flex-col gap-1 px-5 py-4">
            <p className={`font-heading text-2xl font-medium tracking-tighter tabular-nums ${item.tone}`}>
              {item.value}
            </p>
            <p className="text-muted-foreground font-mono text-xs">{item.label}</p>
          </div>
        ))}
      </div>

      <DataTable
        columns={studentColumns}
        data={students}
        getRowKey={(student) => student.id || student.studentId}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={isError ? getErrorMessage(error, 'Gagal memuat data siswa.') : null}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada data siswa yang sesuai filter."
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-foreground text-base font-medium tracking-tight">Daftar Siswa</h2>
              <p className="text-muted-foreground text-xs">
                {canWrite
                  ? 'Pilih aksi pada baris siswa: Detail, Edit, atau Hapus.'
                  : 'Klik Detail untuk melihat profil lengkap dan riwayat kelas siswa.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 size-4" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                  placeholder="Cari ID, kode, nama, telepon..."
                  className="bg-background h-9 rounded-lg border py-1.5 pr-3 pl-9 text-sm"
                />
              </div>

              <Select
                value={statusFilter || '__all__'}
                onValueChange={(value) => {
                  setPage(1);
                  setStatusFilter(value === '__all__' ? '' : (value as StudentStatus));
                }}
              >
                <SelectTrigger className="w-[160px] rounded-lg">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Semua Status</SelectItem>
                  {STUDENT_STATUSES.map((statusOption) => (
                    <SelectItem key={statusOption} value={statusOption}>
                      {STUDENT_STATUS_LABEL[statusOption]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <label className="bg-background text-muted-foreground inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => {
                    setPage(1);
                    setIncludeArchived(e.target.checked);
                  }}
                />
                Termasuk arsip
              </label>
            </div>
          </div>
        }
        footer={
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemLabel="siswa"
            onPageChange={setPage}
            disabled={isLoading}
          />
        }
      />

      <StudentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        student={editingStudent}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onSubmitValues={handleFormSubmit}
      />

      <StudentDetailDialog
        open={Boolean(detailId)}
        onOpenChange={(open) => !open && setDetailId(null)}
        student={detailQuery.data ?? null}
        isLoading={detailQuery.isLoading}
      />

      <ConfirmDeleteDialog
        open={Boolean(deletingStudent)}
        onOpenChange={(open) => !open && setDeletingStudent(null)}
        title="Hapus Data Siswa"
        description={`Yakin ingin menghapus siswa ${deletingStudent?.fullName ?? ''} (${deletingStudent?.studentCode ?? ''})? Tindakan ini tidak dapat dibatalkan.`}
        isDeleting={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default StudentsPage;
