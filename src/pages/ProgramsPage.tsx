import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { programsService } from '@/services/programs/programsService';
import type {
  CreatePeriodPayload,
  CreateProgramPayload,
  CreateTeacherPayload,
  PeriodResponse,
  ProgramResponse,
  TeacherResponse,
  UpdatePeriodPayload,
  UpdateProgramPayload,
  UpdateTeacherPayload,
} from '@/types/program.types';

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Programs state
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [programTypeFilter, setProgramTypeFilter] = useState<string>('');
  const [isActiveFilter, setIsActiveFilter] = useState<'' | 'true' | 'false'>('');
  const [requiresPretestFilter, setRequiresPretestFilter] = useState<'' | 'true' | 'false'>('');

  // Teachers & Periods state
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState<boolean>(false);
  const [periods, setPeriods] = useState<PeriodResponse[]>([]);
  const [loadingPeriods, setLoadingPeriods] = useState<boolean>(false);

  // Program modal
  const [showProgramModal, setShowProgramModal] = useState<boolean>(false);
  const [editingProgram, setEditingProgram] = useState<ProgramResponse | null>(null);
  const [programForm, setProgramForm] = useState<CreateProgramPayload>({
    programName: '',
    programType: 'reguler',
    levelCode: '',
    availableModes: 'offline,online',
    priceIdr: 0,
    defaultQuota: 15,
    sessionCount: 20,
    requiresPretest: false,
    requiredHskCert: '',
    packageComponents: '',
    isActive: true,
  });

  // Teacher modal
  const [showTeacherModal, setShowTeacherModal] = useState<boolean>(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherResponse | null>(null);
  const [teacherForm, setTeacherForm] = useState<CreateTeacherPayload>({
    name: '',
    specialization: '',
  });

  // Period modal
  const [showPeriodModal, setShowPeriodModal] = useState<boolean>(false);
  const [editingPeriod, setEditingPeriod] = useState<PeriodResponse | null>(null);
  const [periodForm, setPeriodForm] = useState<CreatePeriodPayload>({
    periodId: '',
    month: '2026-12',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    dpDeadline: '2026-12-05',
  });

  const [submitting, setSubmitting] = useState<boolean>(false);

  const notifySuccess = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchPrograms = useCallback(async () => {
    setLoadingPrograms(true);
    setErrorMsg(null);
    try {
      const list = await programsService.getAll({
        search: search || undefined,
        programType: programTypeFilter || undefined,
        isActive: isActiveFilter || undefined,
        requiresPretest: requiresPretestFilter || undefined,
      });
      setPrograms(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar program');
    } finally {
      setLoadingPrograms(false);
    }
  }, [search, programTypeFilter, isActiveFilter, requiresPretestFilter]);

  const fetchTeachers = useCallback(async () => {
    setLoadingTeachers(true);
    setErrorMsg(null);
    try {
      const list = await programsService.getTeachers();
      setTeachers(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar pengajar');
    } finally {
      setLoadingTeachers(false);
    }
  }, []);

  const fetchPeriods = useCallback(async () => {
    setLoadingPeriods(true);
    setErrorMsg(null);
    try {
      const list = await programsService.getPeriods();
      setPeriods(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar periode');
    } finally {
      setLoadingPeriods(false);
    }
  }, []);

  useEffect(() => {
    void fetchPrograms();
    void fetchTeachers();
    void fetchPeriods();
  }, [fetchPrograms, fetchTeachers, fetchPeriods]);

  const handleRefreshActive = () => {
    setErrorMsg(null);
    if (activeSection === 'programs') void fetchPrograms();
    if (activeSection === 'teachers') void fetchTeachers();
    if (activeSection === 'periods') void fetchPeriods();
  };

  // ==========================================
  // PROGRAM HANDLERS
  // ==========================================

  const openCreateProgram = () => {
    if (!canWrite) return;
    setEditingProgram(null);
    setProgramForm({
      programName: '',
      programType: 'reguler',
      levelCode: '',
      availableModes: 'offline,online',
      priceIdr: 0,
      defaultQuota: 15,
      sessionCount: 20,
      requiresPretest: false,
      requiredHskCert: '',
      packageComponents: '',
      isActive: true,
    });
    setShowProgramModal(true);
  };

  const openEditProgram = (item: ProgramResponse) => {
    if (!canWrite) return;
    setEditingProgram(item);
    setProgramForm({
      programName: item.programName,
      programType: item.programType,
      levelCode: item.levelCode,
      availableModes: item.availableModes,
      priceIdr: Number(item.priceIdr),
      defaultQuota: item.defaultQuota,
      sessionCount: item.sessionCount,
      requiresPretest: item.requiresPretest,
      requiredHskCert: item.requiredHskCert ?? '',
      packageComponents: item.packageComponents ?? '',
      isActive: item.isActive,
    });
    setShowProgramModal(true);
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const hskVal = programForm.requiredHskCert?.trim() ? programForm.requiredHskCert.trim() : null;
      const compVal = programForm.packageComponents?.trim()
        ? programForm.packageComponents.trim()
        : null;

      if (editingProgram) {
        const payload: UpdateProgramPayload = {
          programName: programForm.programName.trim(),
          programType: programForm.programType.trim(),
          levelCode: programForm.levelCode.trim(),
          availableModes: programForm.availableModes.trim(),
          priceIdr: Number(programForm.priceIdr),
          defaultQuota: Number(programForm.defaultQuota),
          sessionCount: Number(programForm.sessionCount),
          requiresPretest: programForm.requiresPretest,
          requiredHskCert: hskVal,
          packageComponents: compVal,
          isActive: programForm.isActive,
        };
        await programsService.update(editingProgram.programId, payload);
        notifySuccess(`Program ${editingProgram.programId} berhasil diperbarui`);
      } else {
        const payload: CreateProgramPayload = {
          programName: programForm.programName.trim(),
          programType: programForm.programType.trim(),
          levelCode: programForm.levelCode.trim(),
          availableModes: programForm.availableModes.trim(),
          priceIdr: Number(programForm.priceIdr),
          defaultQuota: Number(programForm.defaultQuota) || 15,
          sessionCount: Number(programForm.sessionCount) || 20,
          requiresPretest: Boolean(programForm.requiresPretest),
          requiredHskCert: hskVal,
          packageComponents: compVal,
          isActive: Boolean(programForm.isActive),
        };
        const created = await programsService.create(payload);
        notifySuccess(`Program ${created.programId} berhasil ditambahkan`);
      }

      setShowProgramModal(false);
      await fetchPrograms();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data program');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProgram = async (item: ProgramResponse) => {
    if (!canWrite) return;
    if (!window.confirm(`Hapus program ${item.programName} (${item.programId})?`)) return;
    setErrorMsg(null);
    try {
      await programsService.delete(item.programId);
      notifySuccess(`Program ${item.programId} berhasil dihapus`);
      await fetchPrograms();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus program');
    }
  };

  // ==========================================
  // TEACHER HANDLERS
  // ==========================================

  const openCreateTeacher = () => {
    if (!canWrite) return;
    setEditingTeacher(null);
    setTeacherForm({ name: '', specialization: '' });
    setShowTeacherModal(true);
  };

  const openEditTeacher = (item: TeacherResponse) => {
    if (!canWrite) return;
    setEditingTeacher(item);
    setTeacherForm({ name: item.name, specialization: item.specialization });
    setShowTeacherModal(true);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingTeacher) {
        const payload: UpdateTeacherPayload = {
          name: teacherForm.name.trim(),
          specialization: teacherForm.specialization.trim(),
        };
        await programsService.updateTeacher(editingTeacher.teacherId, payload);
        notifySuccess(`Pengajar ${editingTeacher.teacherId} berhasil diperbarui`);
      } else {
        const created = await programsService.createTeacher({
          name: teacherForm.name.trim(),
          specialization: teacherForm.specialization.trim(),
        });
        notifySuccess(`Pengajar ${created.teacherId} berhasil ditambahkan`);
      }
      setShowTeacherModal(false);
      await fetchTeachers();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data pengajar');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (item: TeacherResponse) => {
    if (!canWrite) return;
    if (!window.confirm(`Hapus pengajar ${item.name} (${item.teacherId})?`)) return;
    setErrorMsg(null);
    try {
      await programsService.deleteTeacher(item.teacherId);
      notifySuccess(`Pengajar ${item.teacherId} berhasil dihapus`);
      await fetchTeachers();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus pengajar');
    }
  };

  // ==========================================
  // PERIOD HANDLERS
  // ==========================================

  const openCreatePeriod = () => {
    if (!canWrite) return;
    setEditingPeriod(null);
    setPeriodForm({
      periodId: '',
      month: '2026-12',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      dpDeadline: '2026-12-05',
    });
    setShowPeriodModal(true);
  };

  const openEditPeriod = (item: PeriodResponse) => {
    if (!canWrite) return;
    setEditingPeriod(item);
    setPeriodForm({
      periodId: item.periodId,
      month: item.month,
      startDate: formatDateOnly(item.startDate),
      endDate: formatDateOnly(item.endDate),
      dpDeadline: formatDateOnly(item.dpDeadline),
    });
    setShowPeriodModal(true);
  };

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingPeriod) {
        const payload: UpdatePeriodPayload = {
          month: periodForm.month.trim(),
          startDate: periodForm.startDate,
          endDate: periodForm.endDate,
          dpDeadline: periodForm.dpDeadline,
        };
        await programsService.updatePeriod(editingPeriod.periodId, payload);
        notifySuccess(`Periode ${editingPeriod.periodId} berhasil diperbarui`);
      } else {
        const created = await programsService.createPeriod({
          ...(periodForm.periodId?.trim() ? { periodId: periodForm.periodId.trim() } : {}),
          month: periodForm.month.trim(),
          startDate: periodForm.startDate,
          endDate: periodForm.endDate,
          dpDeadline: periodForm.dpDeadline,
        });
        notifySuccess(`Periode ${created.periodId} berhasil ditambahkan`);
      }
      setShowPeriodModal(false);
      await fetchPeriods();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data periode');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePeriod = async (item: PeriodResponse) => {
    if (!canWrite) return;
    if (!window.confirm(`Hapus periode ${item.month} (${item.periodId})?`)) return;
    setErrorMsg(null);
    try {
      await programsService.deletePeriod(item.periodId);
      notifySuccess(`Periode ${item.periodId} berhasil dihapus`);
      await fetchPeriods();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus periode');
    }
  };

  const activeProgramsCount = programs.filter((p) => p.isActive).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header & Navigasi Bagian */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Program, Pengajar & Periode
            </h1>
            {isOwner && (
              <span className="rounded-full border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Mode Pantauan
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Kelola katalog program kursus, data pengajar (Laoshi), dan periode kelas bulanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('programs')}
            className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              activeSection === 'programs'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border bg-background text-foreground hover:bg-muted/50'
            }`}
          >
            Program ({programs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('teachers')}
            className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              activeSection === 'teachers'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border bg-background text-foreground hover:bg-muted/50'
            }`}
          >
            Pengajar ({teachers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('periods')}
            className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              activeSection === 'periods'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border bg-background text-foreground hover:bg-muted/50'
            }`}
          >
            Periode ({periods.length})
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Program</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {programs.length}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Program Aktif</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
            {activeProgramsCount}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Jumlah Pengajar</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {teachers.length}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Jumlah Periode</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {periods.length}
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

      {/* BAGIAN 1: PROGRAM */}
      {activeSection === 'programs' && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, kode level, ID..."
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
              <input
                type="text"
                value={programTypeFilter}
                onChange={(e) => setProgramTypeFilter(e.target.value)}
                placeholder="Tipe program (cth: reguler)"
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
              <select
                value={isActiveFilter}
                onChange={(e) =>
                  setIsActiveFilter(e.target.value as '' | 'true' | 'false')
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Status</option>
                <option value="true">Aktif</option>
                <option value="false">Nonaktif</option>
              </select>
              <select
                value={requiresPretestFilter}
                onChange={(e) =>
                  setRequiresPretestFilter(e.target.value as '' | 'true' | 'false')
                }
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Pre-test</option>
                <option value="true">Wajib Pre-test</option>
                <option value="false">Tanpa Pre-test</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {canWrite && (
                <button
                  type="button"
                  onClick={openCreateProgram}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Program
                </button>
              )}
              <button
                type="button"
                onClick={handleRefreshActive}
                className="rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50"
              >
                Muat Ulang
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID</th>
                  <th className="p-3">Program & Level</th>
                  <th className="p-3">Tipe & Mode</th>
                  <th className="p-3 text-right">Biaya</th>
                  <th className="p-3">Kuota / Sesi</th>
                  <th className="p-3">Status</th>
                  {canWrite && <th className="p-3">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingPrograms ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                      Memuat data program...
                    </td>
                  </tr>
                ) : programs.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="p-6 text-center text-muted-foreground">
                      Belum ada data program.
                    </td>
                  </tr>
                ) : (
                  programs.map((prog) => (
                    <tr key={prog.programId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{prog.programId}</td>
                      <td className="p-3">
                        <div className="font-medium text-foreground">{prog.programName}</div>
                        <div className="text-xs text-muted-foreground">
                          Level: {prog.levelCode}
                          {prog.requiresPretest ? ' · Wajib Pre-test' : ''}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="text-foreground">{prog.programType}</div>
                        <div className="text-xs text-muted-foreground">
                          {prog.availableModes}
                        </div>
                      </td>
                      <td className="p-3 text-right font-semibold tabular-nums text-foreground">
                        {formatRupiah(prog.priceIdr)}
                      </td>
                      <td className="p-3 text-xs tabular-nums text-muted-foreground">
                        Kuota {prog.defaultQuota} · {prog.sessionCount} pertemuan
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            prog.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {prog.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      {canWrite && (
                        <td className="p-3">
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditProgram(prog)}
                              className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                              title="Edit Program"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProgram(prog)}
                              className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                              title="Hapus Program"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BAGIAN 2: PENGAJAR */}
      {activeSection === 'teachers' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs">
            <div className="text-sm font-medium text-foreground">
              Daftar Pengajar / Laoshi ({teachers.length})
            </div>
            <div className="flex gap-2">
              {canWrite && (
                <button
                  type="button"
                  onClick={openCreateTeacher}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Pengajar
                </button>
              )}
              <button
                type="button"
                onClick={handleRefreshActive}
                className="rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50"
              >
                Muat Ulang
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID</th>
                  <th className="p-3">Nama Pengajar</th>
                  <th className="p-3">Spesialisasi</th>
                  {canWrite && <th className="p-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingTeachers ? (
                  <tr>
                    <td colSpan={canWrite ? 4 : 3} className="p-6 text-center text-muted-foreground">
                      Memuat data pengajar...
                    </td>
                  </tr>
                ) : teachers.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 4 : 3} className="p-6 text-center text-muted-foreground">
                      Belum ada data pengajar.
                    </td>
                  </tr>
                ) : (
                  teachers.map((t) => (
                    <tr key={t.teacherId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{t.teacherId}</td>
                      <td className="p-3 font-medium text-foreground">{t.name}</td>
                      <td className="p-3 text-muted-foreground">{t.specialization}</td>
                      {canWrite && (
                        <td className="p-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditTeacher(t)}
                              className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                              title="Edit Pengajar"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTeacher(t)}
                              className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                              title="Hapus Pengajar"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BAGIAN 3: PERIODE */}
      {activeSection === 'periods' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs">
            <div className="text-sm font-medium text-foreground">
              Daftar Periode Kelas ({periods.length})
            </div>
            <div className="flex gap-2">
              {canWrite && (
                <button
                  type="button"
                  onClick={openCreatePeriod}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Periode
                </button>
              )}
              <button
                type="button"
                onClick={handleRefreshActive}
                className="rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50"
              >
                Muat Ulang
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID</th>
                  <th className="p-3">Bulan</th>
                  <th className="p-3">Tanggal Mulai</th>
                  <th className="p-3">Tanggal Selesai</th>
                  <th className="p-3">Batas DP</th>
                  {canWrite && <th className="p-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingPeriods ? (
                  <tr>
                    <td colSpan={canWrite ? 6 : 5} className="p-6 text-center text-muted-foreground">
                      Memuat data periode...
                    </td>
                  </tr>
                ) : periods.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 6 : 5} className="p-6 text-center text-muted-foreground">
                      Belum ada data periode.
                    </td>
                  </tr>
                ) : (
                  periods.map((per) => (
                    <tr key={per.periodId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{per.periodId}</td>
                      <td className="p-3 font-medium text-foreground">{per.month}</td>
                      <td className="p-3 tabular-nums text-muted-foreground">
                        {formatDateOnly(per.startDate)}
                      </td>
                      <td className="p-3 tabular-nums text-muted-foreground">
                        {formatDateOnly(per.endDate)}
                      </td>
                      <td className="p-3 tabular-nums text-muted-foreground">
                        {formatDateOnly(per.dpDeadline)}
                      </td>
                      {canWrite && (
                        <td className="p-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditPeriod(per)}
                              className="rounded-lg border p-1.5 text-foreground hover:bg-muted/50"
                              title="Edit Periode"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeletePeriod(per)}
                              className="rounded-lg border p-1.5 text-destructive hover:bg-destructive/10"
                              title="Hapus Periode"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL PROGRAM */}
      {canWrite && showProgramModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingProgram
                  ? `Edit Program ${editingProgram.programId}`
                  : 'Tambah Program Baru'}
              </h3>
              <button type="button" onClick={() => setShowProgramModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveProgram(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Nama Program *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Mandarin Reguler Shuo 1"
                  value={programForm.programName}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, programName: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Jenis Program *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: reguler"
                    value={programForm.programType}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, programType: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Kode Level *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Shuo 1"
                    value={programForm.levelCode}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, levelCode: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Mode Tersedia *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="offline,online"
                    value={programForm.availableModes}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, availableModes: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Biaya (IDR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={programForm.priceIdr}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, priceIdr: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Kuota Default
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={programForm.defaultQuota ?? 15}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        defaultQuota: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Jumlah Pertemuan
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={programForm.sessionCount ?? 20}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        sessionCount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Syarat Sertifikat HSK (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: HSK 3"
                    value={programForm.requiredHskCert ?? ''}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        requiredHskCert: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Komponen Paket (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Modul, workbook"
                    value={programForm.packageComponents ?? ''}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        packageComponents: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium text-foreground">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(programForm.requiresPretest)}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        requiresPretest: e.target.checked,
                      })
                    }
                  />
                  Wajib Pre-test
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(programForm.isActive)}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, isActive: e.target.checked })
                    }
                  />
                  Program Aktif
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProgramModal(false)}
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

      {/* MODAL PENGAJAR */}
      {canWrite && showTeacherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingTeacher
                  ? `Edit Pengajar ${editingTeacher.teacherId}`
                  : 'Tambah Pengajar Baru'}
              </h3>
              <button type="button" onClick={() => setShowTeacherModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveTeacher(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Nama Pengajar *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Wang Laoshi"
                  value={teacherForm.name}
                  onChange={(e) =>
                    setTeacherForm({ ...teacherForm, name: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Spesialisasi *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Percakapan & HSK"
                  value={teacherForm.specialization}
                  onChange={(e) =>
                    setTeacherForm({ ...teacherForm, specialization: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTeacherModal(false)}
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

      {/* MODAL PERIODE */}
      {canWrite && showPeriodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingPeriod
                  ? `Edit Periode ${editingPeriod.periodId}`
                  : 'Tambah Periode Baru'}
              </h3>
              <button type="button" onClick={() => setShowPeriodModal(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSavePeriod(e)} className="space-y-4">
              {!editingPeriod && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    ID Periode (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Kosongkan untuk otomatis (cth: PR202612)"
                    value={periodForm.periodId ?? ''}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, periodId: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Bulan Periode (YYYY-MM) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="2026-12"
                  value={periodForm.month}
                  onChange={(e) =>
                    setPeriodForm({ ...periodForm, month: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Mulai *
                  </label>
                  <input
                    type="date"
                    required
                    value={periodForm.startDate}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, startDate: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Selesai *
                  </label>
                  <input
                    type="date"
                    required
                    value={periodForm.endDate}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, endDate: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Batas DP *
                  </label>
                  <input
                    type="date"
                    required
                    value={periodForm.dpDeadline}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, dpDeadline: e.target.value })
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPeriodModal(false)}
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

export default ProgramsPage;