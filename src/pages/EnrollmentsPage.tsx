import React, { useCallback, useEffect, useState } from 'react';
import { assessmentsService } from '../services/assessments/assessmentsService';
import {
  AiPredictionResult,
  AssessmentListResponse,
  AssessmentResponse,
  AssessmentTypeValue,
} from '../types/assessment.types';
import { RubricAssessmentForm } from '../components/assessments/RubricAssessmentForm';

const INITIAL_LIST: AssessmentListResponse = {
  assessments: [],
  summary: { total: 0, validatedCount: 0, pendingValidationCount: 0 },
  pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
};

type ActiveSection = 'list' | 'rubric';

export const AssessmentsPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<ActiveSection>('list');

  const [data, setData] = useState<AssessmentListResponse>(INITIAL_LIST);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<AiPredictionResult | null>(null);

  const [search, setSearch] = useState<string>('');
  const [assessmentType, setAssessmentType] = useState<AssessmentTypeValue | ''>('');
  const [isValidated, setIsValidated] = useState<'true' | 'false' | ''>('');
  const [page, setPage] = useState<number>(1);

  const fetchAssessments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await assessmentsService.getAll({
        search,
        assessmentType,
        isValidated,
        page,
        limit: 20,
      });
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data penilaian');
    } finally {
      setLoading(false);
    }
  }, [search, assessmentType, isValidated, page]);

  useEffect(() => {
    void fetchAssessments();
  }, [fetchAssessments]);

  const handleToggleValidation = async (item: AssessmentResponse) => {
    setErrorMsg(null);
    try {
      const nextValidated = !item.isValidated;
      await assessmentsService.update(item.assessmentId, {
        isValidated: nextValidated,
        finalLaoshiLevel: nextValidated
          ? item.finalLaoshiLevel || item.modelSuggestedLevel || item.requestedLevel
          : item.finalLaoshiLevel,
      });
      await fetchAssessments();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui status validasi');
    }
  };

  const handleDelete = async (assessmentId: string) => {
    setErrorMsg(null);
    try {
      await assessmentsService.delete(assessmentId);
      await fetchAssessments();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus data penilaian');
    }
  };

  const handleQuickPredictSample = async () => {
    setErrorMsg(null);
    try {
      const prediction = await assessmentsService.predictLevel({
        requestedLevel: 'Shuo 2',
        pronunciationScore: 80,
        fluencyScore: 75,
        grammarScore: 78,
        vocabScore: 82,
        toneScore: 76,
        communicationScore: 80,
      });
      setAiPreview(prediction);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memanggil prediksi AI');
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Header & Navigasi Bagian */}
      <div className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Penilaian & Rekomendasi Level
          </h1>
          <p className="text-sm text-muted-foreground">
            Pre-test wawancara, nilai akhir kelas, saran level AI, dan keputusan validasi Laoshi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('list')}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium border transition-colors ${
              activeSection === 'list'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-foreground hover:bg-muted/50'
            }`}
          >
            Daftar Penilaian ({data.summary.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('rubric')}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium border transition-colors ${
              activeSection === 'rubric'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-foreground hover:bg-muted/50'
            }`}
          >
            Rubrik Poin & Saran AI
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Total Penilaian</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.summary.total}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Tervalidasi Laoshi</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.summary.validatedCount}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <div className="text-xs font-medium text-muted-foreground">Menunggu Validasi</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
            {data.summary.pendingValidationCount}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
          {errorMsg}
        </div>
      )}

      {/* BAGIAN 1: DAFTAR & VALIDASI PENILAIAN */}
      {activeSection === 'list' && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Cari nama siswa, kode, level..."
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              />
              <select
                value={assessmentType}
                onChange={(e) => {
                  setPage(1);
                  setAssessmentType(e.target.value as AssessmentTypeValue | '');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Jenis</option>
                <option value="pretest_wawancara">Pre-test Wawancara</option>
                <option value="nilai_akhir_kelas">Nilai Akhir Kelas</option>
              </select>
              <select
                value={isValidated}
                onChange={(e) => {
                  setPage(1);
                  setIsValidated(e.target.value as 'true' | 'false' | '');
                }}
                className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Semua Status Validasi</option>
                <option value="true">Tervalidasi</option>
                <option value="false">Belum Validasi</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleQuickPredictSample()}
                className="rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50"
              >
                Uji Prediksi AI (Sample)
              </button>
              <button
                type="button"
                onClick={() => void fetchAssessments()}
                className="rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted/50"
              >
                Muat Ulang
              </button>
            </div>
          </div>

          {aiPreview && (
            <div className="space-y-1 rounded-xl border bg-muted/40 p-4 text-sm">
              <div className="font-semibold text-foreground">
                Hasil Prediksi ({aiPreview.track.toUpperCase()}): {aiPreview.modelSuggestedLevel}{' '}
                (Skor: {aiPreview.totalScore})
              </div>
              <div className="text-xs text-muted-foreground">
                Status: {aiPreview.aiStatus} — {aiPreview.aiMessage}
              </div>
            </div>
          )}

          {/* Tabel */}
          <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">ID</th>
                  <th className="p-3">Siswa</th>
                  <th className="p-3">Jenis</th>
                  <th className="p-3">Diminta</th>
                  <th className="p-3">Skor Total</th>
                  <th className="p-3">Saran AI</th>
                  <th className="p-3">Final Laoshi</th>
                  <th className="p-3">Validasi</th>
                  <th className="p-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-muted-foreground">
                      Memuat data...
                    </td>
                  </tr>
                ) : data.assessments.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-muted-foreground">
                      Belum ada data penilaian.
                    </td>
                  </tr>
                ) : (
                  data.assessments.map((row) => (
                    <tr key={row.assessmentId} className="hover:bg-muted/20">
                      <td className="p-3 font-mono text-xs">{row.assessmentId}</td>
                      <td className="p-3">
                        <div className="font-medium text-foreground">
                          {row.studentName ?? row.studentId}
                        </div>
                        {row.studentCode && (
                          <div className="text-xs text-muted-foreground">{row.studentCode}</div>
                        )}
                      </td>
                      <td className="p-3">{row.assessmentType}</td>
                      <td className="p-3">{row.requestedLevel}</td>
                      <td className="p-3 font-semibold tabular-nums text-foreground">
                        {row.totalScore}
                      </td>
                      <td className="p-3">{row.modelSuggestedLevel ?? '-'}</td>
                      <td className="p-3">{row.finalLaoshiLevel ?? '-'}</td>
                      <td className="p-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            row.isValidated
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {row.isValidated ? 'Tervalidasi' : 'Belum'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleValidation(row)}
                            className="rounded-lg border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/50"
                          >
                            {row.isValidated ? 'Batalkan' : 'Validasi'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(row.assessmentId)}
                            className="rounded-lg border px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
                          >
                            Hapus
                          </button>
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
              Halaman {data.pagination.page} dari {data.pagination.totalPages} ({data.pagination.total}{' '}
              data)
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
        </div>
      )}

      {/* BAGIAN 2: RUBRIK POIN & SARAN AI (KEPUTUSAN DI LAOSHI) */}
      {activeSection === 'rubric' && (
        <RubricAssessmentForm
          onSaveAssessment={async () => {
            await fetchAssessments();
          }}
        />
      )}
    </div>
  );
};

export default AssessmentsPage;