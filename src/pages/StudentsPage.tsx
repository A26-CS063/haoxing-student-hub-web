import React, { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { studentsService } from '@/services/students/studentsService';
import {
  STUDENT_STATUSES,
  STUDENT_STATUS_LABEL,
  type CreateStudentPayload,
  type Student,
  type StudentStatus,
  type StudentStatusSummary,
  type UpdateStudentPayload,
} from '@/types/student.type';

interface StudentFormState {
  fullName: string;
  phone: string;
  city: string;
  age: string;
  highestHskCert: string;
  recommendedHsk: string;
  status: StudentStatus;
  hasPretest: boolean;
  isArchived: boolean;
  notes: string;
}

const EMPTY_FORM: StudentFormState = {
  fullName: '',
  phone: '',
  city: '',
  age: '',
  highestHskCert: '',
  recommendedHsk: '',
  status: 'calon',
  hasPretest: false,
  isArchived: false,
  notes: '',
};

type CrudAction = 'read' | 'create' | 'update' | 'delete' | null;

function toFormState(student: Student): StudentFormState {
  return {
    fullName: student.fullName,
    phone: student.phone,
    city: student.city ?? '',
    age: student.age !== null && student.age !== undefined ? String(student.age) : '',
    highestHskCert: student.highestHskCert ?? '',
    recommendedHsk: student.recommendedHsk ?? '',
    status: student.status,
    hasPretest: student.hasPretest,
    isArchived: student.isArchived,
    notes: student.notes ?? '',
  };
}

function parseOptionalAge(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.floor(num);
}

function parseOptionalString(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const StudentsPage: React.FC = () => {
  const { canWrite, isOwner } = useAuth();

  // Tampilkan Data Siswa (Read list)
  const [students, setStudents] = useState<Student[]>([]);
  const [summaryFromApi, setSummaryFromApi] = useState<StudentStatusSummary | undefined>(
    undefined,
  );
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StudentStatus | ''>('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Pilih Aksi: Read / Create / Update / Delete
  const [activeAction, setActiveAction] = useState<CrudAction>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // State Form Create / Update
  const [formState, setFormState] = useState<StudentFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await studentsService.getAll({
        page,
        pageSize: 20,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        includeArchived,
      });
      setStudents(res.items);
      setTotalPages(res.totalPages);
      setTotalItems(res.total);
      setSummaryFromApi(res.summary);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat data siswa dari database.',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, includeArchived]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const summary = useMemo(() => {
    if (summaryFromApi) return summaryFromApi;
    return {
      total: totalItems || students.length,
      calon: students.filter((s) => s.status === 'calon').length,
      terdaftar: students.filter((s) => s.status === 'terdaftar').length,
      aktif: students.filter((s) => s.status === 'aktif').length,
      selesai: students.filter((s) => s.status === 'selesai').length,
      batal: students.filter((s) => s.status === 'batal').length,
    };
  }, [summaryFromApi, totalItems, students]);

  function resetActionPanel() {
    setActiveAction(null);
    setSelectedStudent(null);
    setFormState(EMPTY_FORM);
    setLoadingDetail(false);
  }

  // Aksi: Read -> Lihat Detail Siswa
  async function handleSelectRead(student: Student) {
    setInfoMsg(null);
    setErrorMsg(null);
    setSelectedStudent(student);
    setActiveAction('read');
    setLoadingDetail(true);
    try {
      const detail = await studentsService.getById(student.studentId || student.id);
      setSelectedStudent(detail);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat detail lengkap siswa.',
      );
    } finally {
      setLoadingDetail(false);
    }
  }

  // Aksi: Create -> Tambah Siswa
  function handleSelectCreate() {
    if (!canWrite) return;
    setInfoMsg(null);
    setErrorMsg(null);
    setSelectedStudent(null);
    setFormState(EMPTY_FORM);
    setActiveAction('create');
  }

  // Aksi: Update -> Edit Data Siswa
  function handleSelectUpdate(student: Student) {
    if (!canWrite) return;
    setInfoMsg(null);
    setErrorMsg(null);
    setSelectedStudent(student);
    setFormState(toFormState(student));
    setActiveAction('update');
  }

  // Aksi: Delete -> Hapus Data Siswa
  function handleSelectDelete(student: Student) {
    if (!canWrite) return;
    setInfoMsg(null);
    setErrorMsg(null);
    setSelectedStudent(student);
    setActiveAction('delete');
  }

  async function handleSaveForm(e: FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setErrorMsg(null);
    setInfoMsg(null);

    if (!formState.fullName.trim()) {
      setErrorMsg('Nama lengkap siswa wajib diisi.');
      return;
    }

    if (!formState.phone.trim()) {
      setErrorMsg('Nomor telepon / WhatsApp siswa wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (activeAction === 'create') {
        const createPayload: CreateStudentPayload = {
          fullName: formState.fullName.trim(),
          phone: formState.phone.trim(),
          city: parseOptionalString(formState.city),
          age: parseOptionalAge(formState.age),
          highestHskCert: parseOptionalString(formState.highestHskCert),
          recommendedHsk: parseOptionalString(formState.recommendedHsk),
          status: formState.status,
          hasPretest: formState.hasPretest,
          notes: parseOptionalString(formState.notes),
        };
        const created = await studentsService.create(createPayload);
        setInfoMsg(
          `Siswa "${created.fullName}" (${created.studentCode}) berhasil ditambahkan ke database.`,
        );
      } else if (activeAction === 'update' && selectedStudent) {
        const targetId = selectedStudent.studentId || selectedStudent.id;
        const updatePayload: UpdateStudentPayload = {
          fullName: formState.fullName.trim(),
          phone: formState.phone.trim(),
          city: parseOptionalString(formState.city),
          age: parseOptionalAge(formState.age),
          highestHskCert: parseOptionalString(formState.highestHskCert),
          recommendedHsk: parseOptionalString(formState.recommendedHsk),
          status: formState.status,
          hasPretest: formState.hasPretest,
          isArchived: formState.isArchived,
          notes: parseOptionalString(formState.notes),
        };
        const updated = await studentsService.update(targetId, updatePayload);
        setInfoMsg(
          `Data siswa "${updated.fullName}" (${updated.studentCode}) berhasil diperbarui.`,
        );
      }

      resetActionPanel();
      await loadStudents();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data siswa ke database.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!canWrite || !selectedStudent) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const targetId = selectedStudent.studentId || selectedStudent.id;
      const targetName = selectedStudent.fullName;
      await studentsService.delete(targetId);
      setInfoMsg(`Data siswa "${targetName}" berhasil dihapus dari database.`);
      resetActionPanel();
      await loadStudents();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus data siswa dari database.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header: Manajemen Data Siswa */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Manajemen Data Siswa
            </h1>
            {isOwner && <Badge variant="outline">Mode Pantauan</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            {canWrite
              ? 'Tampilkan data siswa lalu pilih aksi Read, Create, Update, atau Delete yang terhubung ke database siswa.'
              : 'Pantau profil, status akademik, dan riwayat kelas siswa (akses baca saja).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadStudents()}
            disabled={loading}
          >
            <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} />
            Muat Ulang
          </Button>
          {canWrite && (
            <Button type="button" size="sm" onClick={handleSelectCreate}>
              <Plus className="size-4" />
              Create • Tambah Siswa
            </Button>
          )}
        </div>
      </div>

      {/* Ringkasan Status Siswa */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="py-3">
          <CardContent className="px-4">
            <div className="text-xs text-muted-foreground">Total</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {summary.total}
            </div>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <div className="text-xs text-muted-foreground">Calon</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {summary.calon}
            </div>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <div className="text-xs text-muted-foreground">Terdaftar</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {summary.terdaftar}
            </div>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <div className="text-xs text-muted-foreground">Aktif</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {summary.aktif}
            </div>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <div className="text-xs text-muted-foreground">Selesai</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {summary.selesai}
            </div>
          </CardContent>
        </Card>
        <Card className="py-3">
          <CardContent className="px-4">
            <div className="text-xs text-muted-foreground">Batal</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {summary.batal}
            </div>
          </CardContent>
        </Card>
      </div>

      {errorMsg && (
        <Alert variant="destructive">
          <AlertTitle>Terjadi Kesalahan</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {infoMsg && (
        <Alert>
          <AlertTitle>Status Database</AlertTitle>
          <AlertDescription>{infoMsg}</AlertDescription>
        </Alert>
      )}

      {/* PANEL AKSI: READ (LIHAT DETAIL) / CREATE (TAMBAH) / UPDATE (EDIT) / DELETE (HAPUS) */}
      {activeAction === 'read' && selectedStudent && (
        <Card className="border-primary/40">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">Lihat Detail Siswa</CardTitle>
                <Badge variant="secondary">Read</Badge>
                {loadingDetail && <Badge variant="outline">Memuat detail...</Badge>}
              </div>
              <CardDescription>
                Detail profil, status akademik, riwayat kelas, dan penilaian siswa.
              </CardDescription>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={resetActionPanel}>
              <X className="size-4" />
              Tutup
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Nama Lengkap</div>
                <div className="font-semibold">{selectedStudent.fullName}</div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">ID / Kode Siswa</div>
                <div className="font-mono text-xs font-semibold">
                  {selectedStudent.studentId || selectedStudent.id} ({selectedStudent.studentCode})
                </div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Telepon / WA</div>
                <div className="font-medium">{selectedStudent.phone || '-'}</div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Status</div>
                <div className="font-semibold">
                  {STUDENT_STATUS_LABEL[selectedStudent.status]}
                </div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Kota / Usia</div>
                <div>
                  {selectedStudent.city || '-'}
                  {selectedStudent.age ? ` • ${selectedStudent.age} th` : ''}
                </div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Sertifikat HSK Tertinggi</div>
                <div>{selectedStudent.highestHskCert || '-'}</div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Rekomendasi HSK</div>
                <div>{selectedStudent.recommendedHsk || '-'}</div>
              </div>
              <div className="rounded-xl border p-3">
                <div className="text-xs text-muted-foreground">Pre-test</div>
                <div>{selectedStudent.hasPretest ? 'Sudah Pre-test' : 'Belum Pre-test'}</div>
              </div>
            </div>

            {selectedStudent.notes && (
              <div className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Catatan: </span>
                {selectedStudent.notes}
              </div>
            )}

            {selectedStudent.enrolledClasses && selectedStudent.enrolledClasses.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Kelas Terdaftar
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedStudent.enrolledClasses.map((enr) => (
                    <div key={enr.enrollmentId} className="rounded-xl border p-3 text-xs">
                      <div className="font-semibold">
                        {enr.classSchedule?.program?.programName ?? enr.classId}
                      </div>
                      <div className="text-muted-foreground">
                        Grup: {enr.classSchedule?.groupName ?? '-'} • Pengajar:{' '}
                        {enr.classSchedule?.teacher?.name ?? '-'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {canWrite && (
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectUpdate(selectedStudent)}
                >
                  <Pencil className="size-4" />
                  Edit Data Siswa
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {canWrite && (activeAction === 'create' || activeAction === 'update') && (
        <Card className="border-primary/40">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  {activeAction === 'create' ? 'Tambah Siswa' : 'Edit Data Siswa'}
                </CardTitle>
                <Badge variant="secondary">
                  {activeAction === 'create' ? 'Create' : 'Update'}
                </Badge>
              </div>
              <CardDescription>
                {activeAction === 'create'
                  ? 'Simpan data siswa baru ke database melalui layanan siswa.'
                  : `Perbarui data siswa "${selectedStudent?.fullName ?? ''}" di database.`}
              </CardDescription>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={resetActionPanel}>
              <X className="size-4" />
              Batal
            </Button>
          </CardHeader>

          <CardContent>
            <form onSubmit={(e) => void handleSaveForm(e)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="stu-fullname" className="text-xs font-semibold">
                    Nama Lengkap *
                  </label>
                  <input
                    id="stu-fullname"
                    type="text"
                    placeholder="Contoh: Nadia Kusuma"
                    value={formState.fullName}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="stu-phone" className="text-xs font-semibold">
                    Nomor Telepon / WhatsApp *
                  </label>
                  <input
                    id="stu-phone"
                    type="text"
                    placeholder="Contoh: 081234567890"
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="stu-status" className="text-xs font-semibold">
                    Status Siswa
                  </label>
                  <select
                    id="stu-status"
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        status: e.target.value as StudentStatus,
                      }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  >
                    {STUDENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STUDENT_STATUS_LABEL[st]} ({st})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="stu-city" className="text-xs font-semibold">
                    Kota / Domisili
                  </label>
                  <input
                    id="stu-city"
                    type="text"
                    placeholder="Contoh: Bandung / Online"
                    value={formState.city}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="stu-age" className="text-xs font-semibold">
                    Usia
                  </label>
                  <input
                    id="stu-age"
                    type="number"
                    min={1}
                    max={120}
                    placeholder="Contoh: 21"
                    value={formState.age}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, age: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="stu-hsk" className="text-xs font-semibold">
                    Sertifikat HSK Tertinggi
                  </label>
                  <input
                    id="stu-hsk"
                    type="text"
                    placeholder="Contoh: HSK 2"
                    value={formState.highestHskCert}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        highestHskCert: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="stu-rec-hsk" className="text-xs font-semibold">
                    Rekomendasi HSK
                  </label>
                  <input
                    id="stu-rec-hsk"
                    type="text"
                    placeholder="Contoh: HSK 3"
                    value={formState.recommendedHsk}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        recommendedHsk: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-5 text-xs font-medium">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formState.hasPretest}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          hasPretest: e.target.checked,
                        }))
                      }
                    />
                    Sudah Pre-test
                  </label>

                  {activeAction === 'update' && (
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formState.isArchived}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            isArchived: e.target.checked,
                          }))
                        }
                      />
                      Arsipkan
                    </label>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="stu-notes" className="text-xs font-semibold">
                  Catatan
                </label>
                <textarea
                  id="stu-notes"
                  rows={2}
                  placeholder="Catatan tambahan siswa..."
                  value={formState.notes}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetActionPanel}
                  disabled={submitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={submitting}>
                  {submitting
                    ? 'Menyimpan...'
                    : activeAction === 'create'
                      ? 'Simpan Siswa Baru'
                      : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {canWrite && activeAction === 'delete' && selectedStudent && (
        <Card className="border-destructive/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg text-destructive">Hapus Data Siswa</CardTitle>
              <Badge variant="outline">Delete</Badge>
            </div>
            <CardDescription>
              Hapus data siswa <strong className="text-foreground">{selectedStudent.fullName}</strong> (
              {selectedStudent.studentCode}) dari database siswa?
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetActionPanel}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void handleConfirmDelete()}
              disabled={submitting}
            >
              <Trash2 className="size-4" />
              {submitting ? 'Menghapus...' : 'Ya, Hapus Siswa'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* TAMPILKAN DATA SISWA & PILIH AKSI */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Tampilkan Data Siswa</CardTitle>
            <CardDescription>
              {canWrite
                ? 'Pilih aksi pada baris siswa: Read (Detail), Update (Edit), atau Delete (Hapus).'
                : 'Klik Detail untuk melihat profil lengkap dan riwayat kelas siswa.'}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Cari ID, kode, nama, telepon..."
                className="rounded-lg border bg-background py-2 pr-3 pl-9 text-sm"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value as StudentStatus | '');
              }}
              className="rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <option value="">Semua Status</option>
              {STUDENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STUDENT_STATUS_LABEL[st]}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs">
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
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID / Kode Siswa</th>
                  <th className="p-3">Nama Siswa</th>
                  <th className="p-3">Program / Level</th>
                  <th className="p-3">Telepon</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Pilih Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-muted-foreground">
                      Memuat data siswa...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-muted-foreground">
                      Belum ada data siswa.
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
                    <tr key={student.id || student.studentId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">
                        <div className="font-semibold text-foreground">
                          {student.studentId || student.id || '-'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Kode: {student.studentCode || '-'}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium">{student.fullName}</div>
                        {student.isArchived && (
                          <span className="text-[11px] text-muted-foreground">(Diarsipkan)</span>
                        )}
                      </td>
                      <td className="p-3 text-xs">
                        <div>{student.program}</div>
                        <div className="text-muted-foreground">
                          Level: {student.level ?? '-'}
                        </div>
                      </td>
                      <td className="p-3 text-xs">{student.phone || '-'}</td>
                      <td className="p-3">
                        <Badge
                          variant={student.status === 'aktif' ? 'secondary' : 'outline'}
                        >
                          {STUDENT_STATUS_LABEL[student.status]}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleSelectRead(student)}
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
                                onClick={() => handleSelectUpdate(student)}
                              >
                                <Pencil className="size-3.5" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSelectDelete(student)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                                Hapus
                              </Button>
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
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Halaman {page} dari {totalPages} ({totalItems} data)
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StudentsPage;