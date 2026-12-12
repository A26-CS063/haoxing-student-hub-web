import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Eye, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  ClassRequestError,
  classesService,
} from '@/services/classes/classesService';
import type {
  ClassListResponse,
  ClassScheduleConflictDetail,
  ClassScheduleDetail,
  ClassScheduleSummary,
  CreateClassPayload,
  UpdateClassPayload,
} from '@/types/class.types';

const INITIAL_CLASSES: ClassListResponse = {
  classes: [],
  pagination: {
    page: 1,
    limit: 20,
    totalItems: 0,
    totalPages: 1,
  },
};

export const ClassesPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [data, setData] = useState<ClassListResponse>(INITIAL_CLASSES);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictsList, setConflictsList] = useState<ClassScheduleConflictDetail[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filter
  const [search, setSearch] = useState<string>('');
  const [periodIdFilter, setPeriodIdFilter] = useState<string>('');
  const [programIdFilter, setProgramIdFilter] = useState<string>('');
  const [teacherIdFilter, setTeacherIdFilter] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  // Detail modal
  const [detailItem, setDetailItem] = useState<ClassScheduleDetail | null>(null);

  // Create / Edit modal
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ClassScheduleSummary | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [createForm, setCreateForm] = useState<CreateClassPayload>({
    periodId: '',
    programId: '',
    groupName: '',
    teacherId: '',
    room: '',
    startTime: '08:30',
    endTime: '10:00',
    quotaMax: undefined,
  });

  const [updateForm, setUpdateForm] = useState<UpdateClassPayload>({
    groupName: '',
    teacherId: '',
    room: '',
    startTime: '',
    endTime: '',
    quotaMax: 1,
  });

  const notifySuccess = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await classesService.getAll({
        search: search || undefined,
        periodId: periodIdFilter || undefined,
        programId: programIdFilter || undefined,
        teacherId: teacherIdFilter || undefined,
        page,
        limit: 20,
      });
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat jadwal kelas');
    } finally {
      setLoading(false);
    }
  }, [search, periodIdFilter, programIdFilter, teacherIdFilter, page]);

  useEffect(() => {
    void fetchClasses();
  }, [fetchClasses]);

  const openCreateModal = () => {
    if (!canWrite) return;
    setEditingItem(null);
    setConflictsList([]);
    setCreateForm({
      periodId: '',
      programId: '',
      groupName: '',
      teacherId: '',
      room: '',
      startTime: '08:30',
      endTime: '10:00',
      quotaMax: undefined,
    });
    setShowFormModal(true);
  };

  const openEditModal = (item: ClassScheduleSummary) => {
    if (!canWrite) return;
    setEditingItem(item);
    setConflictsList([]);
    setUpdateForm({
      groupName: item.groupName,
      teacherId: item.teacherId,
      room: item.room,
      startTime: item.startTime,
      endTime: item.endTime,
      quotaMax: item.quotaMax,
    });
    setShowFormModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setErrorMsg(null);
    setConflictsList([]);

    try {
      if (editingItem) {
        await classesService.update(editingItem.classId, {
          groupName: updateForm.groupName?.trim() || undefined,
          teacherId: updateForm.teacherId?.trim() || undefined,
          room: updateForm.room?.trim() || undefined,
          startTime: updateForm.startTime?.trim() || undefined,
          endTime: updateForm.endTime?.trim() || undefined,
          quotaMax:
            typeof updateForm.quotaMax === 'number' && updateForm.quotaMax >= 1
              ? updateForm.quotaMax
              : undefined,
        });
        notifySuccess(`Jadwal kelas ${editingItem.classId} berhasil diperbarui`);
      } else {
        const created = await classesService.create({
          periodId: createForm.periodId.trim(),
          programId: createForm.programId.trim(),
          groupName: createForm.groupName.trim(),
          teacherId: createForm.teacherId.trim(),
          room: createForm.room.trim(),
          startTime: createForm.startTime.trim(),
          endTime: createForm.endTime.trim(),
          ...(createForm.quotaMax && createForm.quotaMax >= 1
            ? { quotaMax: createForm.quotaMax }
            : {}),
        });
        notifySuccess(`Jadwal kelas ${created.classId} berhasil ditambahkan`);
      }

      setShowFormModal(false);
      await fetchClasses();
    } catch (err) {
      if (err instanceof ClassRequestError && err.conflicts?.length) {
        setConflictsList(err.conflicts);
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan jadwal kelas'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDetail = async (classId: string) => {
    setErrorMsg(null);
    try {
      const detail = await classesService.getById(classId);
      setDetailItem(detail);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat detail jadwal kelas'
      );
    }
  };

  const handleDeleteClass = async (item: ClassScheduleSummary) => {
    if (!canWrite) return;
    if (!window.confirm(`Hapus jadwal kelas ${item.classId} (${item.groupName})?`)) {
      return;
    }
    setErrorMsg(null);
    try {
      await classesService.delete(item.classId);
      notifySuccess(`Jadwal kelas ${item.classId} berhasil dihapus`);
      await fetchClasses();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus jadwal kelas'
      );
    }
  };

  const fullClassCount = data.classes.filter((c) => c.isFull).length;
  const totalEnrolled = data.classes.reduce((acc, c) => acc + c.enrolledCount, 0);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Jadwal Kelas
            </h1>
            {isOwner && (
              <span className="rounded-full border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Mode Pantauan
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Kelola jadwal kelas per periode, pengajar, ruang, kuota siswa, dan deteksi bentrok waktu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Tambah Kelas
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchClasses()}
            className="rounded-lg border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/50"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Jadwal Kelas</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.pagination.totalItems}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Siswa Terdaftar</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {totalEnrolled}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Kelas Penuh</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {fullClassCount}
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
          <div className="flex items-center justify-between">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          {conflictsList.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs">
              {conflictsList.map((c, idx) => (
                <li key={`${c.conflictingClassId}-${idx}`}>{c.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Cari ID, kelompok, ruang, program, guru..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={periodIdFilter}
            onChange={(e) => {
              setPage(1);
              setPeriodIdFilter(e.target.value);
            }}
            placeholder="ID Periode..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={programIdFilter}
            onChange={(e) => {
              setPage(1);
              setProgramIdFilter(e.target.value);
            }}
            placeholder="ID Program..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={teacherIdFilter}
            onChange={(e) => {
              setPage(1);
              setTeacherIdFilter(e.target.value);
            }}
            placeholder="ID Pengajar..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        {(search || periodIdFilter || programIdFilter || teacherIdFilter) && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearch('');
              setPeriodIdFilter('');
              setProgramIdFilter('');
              setTeacherIdFilter('');
            }}
            className="rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/50"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Tabel Jadwal Kelas */}
      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Program & Kelompok</th>
              <th className="p-3">Periode</th>
              <th className="p-3">Waktu & Ruang</th>
              <th className="p-3">Pengajar</th>
              <th className="p-3">Kuota</th>
              <th className="p-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">
                  Memuat jadwal kelas...
                </td>
              </tr>
            ) : data.classes.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">
                  Belum ada jadwal kelas.
                </td>
              </tr>
            ) : (
              data.classes.map((row) => (
                <tr key={row.classId} className="hover:bg-muted/20">
                  <td className="p-3 font-mono text-xs">{row.classId}</td>
                  <td className="p-3">
                    <div className="font-medium text-foreground">
                      {row.program.programName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {row.groupName} · {row.program.levelCode}
                    </div>
                  </td>
                  <td className="p-3 text-foreground">
                    <div>{row.period.month}</div>
                    <div className="text-xs text-muted-foreground">{row.periodId}</div>
                  </td>
                  <td className="p-3">
                    <div className="tabular-nums text-foreground">
                      {row.startTime} – {row.endTime}
                    </div>
                    <div className="text-xs text-muted-foreground">Ruang {row.room}</div>
                  </td>
                  <td className="p-3">
                    <div className="text-foreground">{row.teacher.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.teacher.specialization}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="font-medium tabular-nums text-foreground">
                      {row.enrolledCount}/{row.quotaMax}
                    </div>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.isFull
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {row.isFull ? 'Penuh' : `Sisa ${row.remainingQuota}`}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleOpenDetail(row.classId)}
                        className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                        title="Detail & Siswa Terdaftar"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      {canWrite && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                            title="Edit Kelas"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteClass(row)}
                            className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                            title="Hapus Kelas"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Halaman {data.pagination.page} dari {data.pagination.totalPages} (
          {data.pagination.totalItems} data)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
            className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium text-foreground disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      </div>

      {/* Modal Tambah / Edit Kelas */}
      {canWrite && showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingItem ? `Edit Jadwal Kelas ${editingItem.classId}` : 'Tambah Jadwal Kelas'}
              </h3>
              <button type="button" onClick={() => setShowFormModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitForm(e)} className="space-y-4">
              {!editingItem && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      ID Periode *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: PR0001"
                      value={createForm.periodId}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, periodId: e.target.value })
                      }
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      ID Program *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: PG0001"
                      value={createForm.programId}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, programId: e.target.value })
                      }
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Kelompok Kelas *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Group A"
                    value={editingItem ? updateForm.groupName ?? '' : createForm.groupName}
                    onChange={(e) =>
                      editingItem
                        ? setUpdateForm({ ...updateForm, groupName: e.target.value })
                        : setCreateForm({ ...createForm, groupName: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    ID Pengajar *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: TC0001"
                    value={editingItem ? updateForm.teacherId ?? '' : createForm.teacherId}
                    onChange={(e) =>
                      editingItem
                        ? setUpdateForm({ ...updateForm, teacherId: e.target.value })
                        : setCreateForm({ ...createForm, teacherId: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Ruang *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: R1"
                    value={editingItem ? updateForm.room ?? '' : createForm.room}
                    onChange={(e) =>
                      editingItem
                        ? setUpdateForm({ ...updateForm, room: e.target.value })
                        : setCreateForm({ ...createForm, room: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Jam Mulai *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="08:30"
                    value={editingItem ? updateForm.startTime ?? '' : createForm.startTime}
                    onChange={(e) =>
                      editingItem
                        ? setUpdateForm({ ...updateForm, startTime: e.target.value })
                        : setCreateForm({ ...createForm, startTime: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Jam Selesai *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="10:00"
                    value={editingItem ? updateForm.endTime ?? '' : createForm.endTime}
                    onChange={(e) =>
                      editingItem
                        ? setUpdateForm({ ...updateForm, endTime: e.target.value })
                        : setCreateForm({ ...createForm, endTime: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Kuota Maksimal (Opsional)
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Default mengikuti kuota program"
                  value={
                    editingItem
                      ? updateForm.quotaMax ?? ''
                      : createForm.quotaMax ?? ''
                  }
                  onChange={(e) => {
                    const num = e.target.value ? Number(e.target.value) : undefined;
                    if (editingItem) {
                      setUpdateForm({ ...updateForm, quotaMax: num });
                    } else {
                      setCreateForm({ ...createForm, quotaMax: num });
                    }
                  }}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="rounded-lg border bg-background px-4 py-2 text-sm text-foreground hover:bg-muted/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Kelas & Daftar Siswa */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                Detail Kelas {detailItem.classId} — {detailItem.groupName}
              </h3>
              <button type="button" onClick={() => setDetailItem(null)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Program</span>
                <span className="font-medium text-foreground">
                  {detailItem.program.programName} ({detailItem.program.levelCode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Waktu & Ruang</span>
                <span className="text-foreground">
                  {detailItem.startTime} – {detailItem.endTime} · Ruang {detailItem.room}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pengajar</span>
                <span className="text-foreground">{detailItem.teacher.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kuota</span>
                <span className="tabular-nums text-foreground">
                  {detailItem.enrolledCount}/{detailItem.quotaMax} siswa
                </span>
              </div>
            </div>

            <div className="mt-5">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Siswa Terdaftar ({detailItem.enrollments.length})
              </h4>
              <div className="max-h-56 overflow-y-auto rounded-lg border">
                <table className="w-full text-left text-xs">
                  <thead className="border-b bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="p-2.5">Enrollment</th>
                      <th className="p-2.5">Nama Siswa</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {detailItem.enrollments.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-4 text-center text-muted-foreground">
                          Belum ada siswa terdaftar di kelas ini.
                        </td>
                      </tr>
                    ) : (
                      detailItem.enrollments.map((enr) => (
                        <tr key={enr.enrollmentId}>
                          <td className="p-2.5 font-mono">{enr.enrollmentId}</td>
                          <td className="p-2.5 font-medium text-foreground">
                            {enr.fullName} ({enr.studentCode ?? enr.studentId})
                          </td>
                          <td className="p-2.5 text-muted-foreground">{enr.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassesPage;