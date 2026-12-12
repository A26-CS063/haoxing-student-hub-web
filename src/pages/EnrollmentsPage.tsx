import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { enrollmentsService } from '@/services/enrollments/enrollmentsService';
import type {
  CreateEnrollmentPayload,
  EnrollmentCheckResult,
  EnrollmentLearningMode,
  EnrollmentListResponse,
  EnrollmentRecord,
} from '@/types/enrollment.types';

const INITIAL_ENROLLMENTS: EnrollmentListResponse = {
  enrollments: [],
  pagination: {
    page: 1,
    limit: 20,
    totalItems: 0,
    totalPages: 1,
  },
};

export const EnrollmentsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  const [data, setData] = useState<EnrollmentListResponse>(INITIAL_ENROLLMENTS);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filter query params sesuai EnrollmentQueryParams
  const [studentIdFilter, setStudentIdFilter] = useState<string>('');
  const [classIdFilter, setClassIdFilter] = useState<string>('');
  const [periodIdFilter, setPeriodIdFilter] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  // Cek konflik jadwal & kuota
  const [checkStudentId, setCheckStudentId] = useState<string>('');
  const [checkClassId, setCheckClassId] = useState<string>('');
  const [checkingConflict, setCheckingConflict] = useState<boolean>(false);
  const [conflictResult, setConflictResult] = useState<EnrollmentCheckResult | null>(null);

  // Form tambah enrollment
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formState, setFormState] = useState<CreateEnrollmentPayload>({
    studentId: '',
    classId: '',
    learningMode: 'offline',
    needsDorm: false,
    registrationId: '',
    itemId: '',
  });

  const notifySuccess = (message: string) => {
    setToastMsg(message);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchEnrollments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await enrollmentsService.getAll({
        studentId: studentIdFilter || undefined,
        classId: classIdFilter || undefined,
        periodId: periodIdFilter || undefined,
        page,
        limit: 20,
      });
      setData(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat data pendaftaran kelas'
      );
    } finally {
      setLoading(false);
    }
  }, [studentIdFilter, classIdFilter, periodIdFilter, page]);

  useEffect(() => {
    void fetchEnrollments();
  }, [fetchEnrollments]);

  const handleCheckConflict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkStudentId.trim() || !checkClassId.trim()) {
      setErrorMsg('ID Siswa dan ID Kelas wajib diisi untuk cek jadwal & kuota.');
      return;
    }

    setCheckingConflict(true);
    setErrorMsg(null);
    try {
      const res = await enrollmentsService.checkConflict({
        studentId: checkStudentId.trim(),
        classId: checkClassId.trim(),
      });
      setConflictResult(res);
    } catch (err) {
      setConflictResult(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengecek konflik jadwal/kuota'
      );
    } finally {
      setCheckingConflict(false);
    }
  };

  const handleCreateEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await enrollmentsService.create({
        studentId: formState.studentId.trim(),
        classId: formState.classId.trim(),
        learningMode: formState.learningMode,
        needsDorm: formState.needsDorm,
        registrationId: formState.registrationId?.trim() || undefined,
        itemId: formState.itemId?.trim() || undefined,
      });

      setShowCreateModal(false);
      setFormState({
        studentId: '',
        classId: '',
        learningMode: 'offline',
        needsDorm: false,
        registrationId: '',
        itemId: '',
      });

      const warningText =
        created.warnings && created.warnings.length > 0
          ? ` (${created.warnings.join(', ')})`
          : '';
      notifySuccess(`Pendaftaran ${created.enrollmentId} berhasil dicatat${warningText}`);
      await fetchEnrollments();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan pendaftaran kelas'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEnrollment = async (row: EnrollmentRecord) => {
    if (!canWrite) return;
    if (!window.confirm(`Hapus data pendaftaran kelas ${row.enrollmentId}?`)) return;
    setErrorMsg(null);
    try {
      await enrollmentsService.delete(row.enrollmentId);
      notifySuccess(`Pendaftaran ${row.enrollmentId} berhasil dihapus`);
      await fetchEnrollments();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus pendaftaran kelas'
      );
    }
  };

  const conflictCheckedCount = data.enrollments.filter((e) => e.conflictChecked).length;
  const quotaVerifiedCount = data.enrollments.filter((e) => e.quotaVerified).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Pendaftaran Kelas
            </h1>
            {isOwner && (
              <span className="rounded-full border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Mode Pantauan
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Penempatan kelas siswa, pengecekan bentrok jadwal & kuota, serta daftar enrollment aktif.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Tambah Pendaftaran
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchEnrollments()}
            className="rounded-lg border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/50"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Pendaftaran</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.pagination.totalItems}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Jadwal Tercek</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {conflictCheckedCount}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Kuota Terverifikasi</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {quotaVerifiedCount}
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
        <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Cek Konflik Jadwal & Kuota */}
      <form
        onSubmit={(e) => void handleCheckConflict(e)}
        className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <ShieldCheck className="h-4 w-4" />
            Cek Jadwal & Kuota
          </span>
          <input
            type="text"
            value={checkStudentId}
            onChange={(e) => setCheckStudentId(e.target.value)}
            placeholder="ID Siswa (cth: ST0001)"
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={checkClassId}
            onChange={(e) => setCheckClassId(e.target.value)}
            placeholder="ID Kelas (cth: CL0001)"
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <button
          type="submit"
          disabled={checkingConflict}
          className="rounded-lg border bg-background px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted/50 disabled:opacity-40"
        >
          {checkingConflict ? 'Mengecek...' : 'Cek Ketersediaan'}
        </button>
      </form>

      {conflictResult && (
        <div className="space-y-2 rounded-xl border bg-muted/40 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-foreground">
              Status Kelayakan ({conflictResult.studentId} → {conflictResult.classId}):{' '}
              <span
                className={
                  conflictResult.eligible ? 'text-emerald-700' : 'text-destructive'
                }
              >
                {conflictResult.eligible ? 'Eligible / Tersedia' : 'Ada Konflik / Penuh'}
              </span>
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              Kuota: {conflictResult.enrolledCount}/{conflictResult.quotaMax} (Sisa:{' '}
              {conflictResult.remainingQuota})
            </span>
          </div>

          {conflictResult.conflicts.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-destructive">
              {conflictResult.conflicts.map((c, idx) => (
                <li key={`${c.conflictingClassId}-${idx}`}>
                  [{c.conflictType}] {c.message} — {c.conflictingProgramName} (
                  {c.conflictingTime})
                </li>
              ))}
            </ul>
          )}

          {conflictResult.warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-amber-800">
              {conflictResult.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Filter Daftar Enrollment */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={studentIdFilter}
            onChange={(e) => {
              setPage(1);
              setStudentIdFilter(e.target.value);
            }}
            placeholder="Filter ID Siswa..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={classIdFilter}
            onChange={(e) => {
              setPage(1);
              setClassIdFilter(e.target.value);
            }}
            placeholder="Filter ID Kelas..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
          <input
            type="text"
            value={periodIdFilter}
            onChange={(e) => {
              setPage(1);
              setPeriodIdFilter(e.target.value);
            }}
            placeholder="Filter ID Periode..."
            className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        {(studentIdFilter || classIdFilter || periodIdFilter) && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setStudentIdFilter('');
              setClassIdFilter('');
              setPeriodIdFilter('');
            }}
            className="rounded-lg border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/50"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Tabel Pendaftaran */}
      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Siswa</th>
              <th className="p-3">Program & Kelas</th>
              <th className="p-3">Jadwal & Pengajar</th>
              <th className="p-3">Periode</th>
              <th className="p-3">Tanggal Daftar</th>
              {canWrite && <th className="p-3">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                  Memuat data...
                </td>
              </tr>
            ) : data.enrollments.length === 0 ? (
              <tr>
                <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                  Belum ada data pendaftaran kelas.
                </td>
              </tr>
            ) : (
              data.enrollments.map((row) => (
                <tr key={row.enrollmentId} className="hover:bg-muted/20">
                  <td className="p-3 font-mono text-xs">{row.enrollmentId}</td>
                  <td className="p-3">
                    <div className="font-medium text-foreground">
                      {row.student?.fullName ?? row.studentId}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {row.student?.studentCode ?? row.studentId}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="font-medium text-foreground">
                      {row.classSchedule.program.programName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {row.classSchedule.groupName} ({row.classId})
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="text-foreground">
                      {row.classSchedule.startTime} – {row.classSchedule.endTime}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {row.classSchedule.teacher?.name ?? '-'}
                      {row.classSchedule.room ? ` · Ruang ${row.classSchedule.room}` : ''}
                    </div>
                  </td>
                  <td className="p-3 text-foreground">{row.classSchedule.period.month}</td>
                  <td className="p-3 text-xs text-muted-foreground">
                    {row.enrolledAt.slice(0, 10)}
                  </td>
                  {canWrite && (
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => void handleDeleteEnrollment(row)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </td>
                  )}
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

      {/* Modal Tambah Pendaftaran */}
      {canWrite && showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                Tambah Pendaftaran Kelas
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateEnrollment(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  ID Siswa *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: ST0001"
                  value={formState.studentId}
                  onChange={(e) =>
                    setFormState({ ...formState, studentId: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  ID Kelas *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: CL0001"
                  value={formState.classId}
                  onChange={(e) =>
                    setFormState({ ...formState, classId: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Mode Belajar
                  </label>
                  <select
                    value={formState.learningMode ?? 'offline'}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        learningMode: e.target.value as EnrollmentLearningMode,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="offline">Offline</option>
                    <option value="online">Online</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    ID Registrasi (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: RG0001"
                    value={formState.registrationId ?? ''}
                    onChange={(e) =>
                      setFormState({ ...formState, registrationId: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={Boolean(formState.needsDorm)}
                  onChange={(e) =>
                    setFormState({ ...formState, needsDorm: e.target.checked })
                  }
                />
                Membutuhkan asrama (needsDorm)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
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
    </div>
  );
};

export default EnrollmentsPage;