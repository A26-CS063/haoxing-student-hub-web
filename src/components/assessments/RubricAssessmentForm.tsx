import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Edit3,
  Loader2,
  RotateCcw,
  Sparkles,
  UserCheck,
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
import { assessmentsService } from '@/services/assessments/assessmentsService';
import type { AiPredictionResult } from '@/types/assessment.types';

export interface RubricCriterionConfig {
  id: string;
  label: string;
  description: string;
  maxPoints: number;
  scoreKey?:
    | 'pronunciationScore'
    | 'fluencyScore'
    | 'grammarScore'
    | 'vocabScore'
    | 'toneScore'
    | 'communicationScore';
}

export interface RubricAssessmentPayload {
  studentName: string;
  studentCode: string;
  requestedLevel: string;
  assessmentTitle: string;
  performanceNotes: string;
  teacherEvaluation: string;
  finalLevel: string;
  scores: Record<string, number>;
  totalScore: number;
  maxTotalScore: number;
  aiPrediction: AiPredictionResult | null;
}

const DEFAULT_CRITERIA: RubricCriterionConfig[] = [
  {
    id: 'pronunciation',
    label: 'Pelafalan (Pronunciation)',
    description: 'Ketepatan artikulasi konsonan dan vokal Mandarin.',
    maxPoints: 100,
    scoreKey: 'pronunciationScore',
  },
  {
    id: 'tone',
    label: 'Nada (Tone / Shengdiao)',
    description: 'Ketepatan 4 nada dan perubahan nada saat berbicara.',
    maxPoints: 100,
    scoreKey: 'toneScore',
  },
  {
    id: 'fluency',
    label: 'Kelancaran (Fluency)',
    description: 'Kelancaran penyampaian tanpa jeda berlebih.',
    maxPoints: 100,
    scoreKey: 'fluencyScore',
  },
  {
    id: 'grammar',
    label: 'Tata Bahasa (Grammar)',
    description: 'Ketepatan struktur kalimat dan partikel.',
    maxPoints: 100,
    scoreKey: 'grammarScore',
  },
  {
    id: 'vocab',
    label: 'Kosakata (Vocabulary)',
    description: 'Ketepatan dan variasi kosakata sesuai level.',
    maxPoints: 100,
    scoreKey: 'vocabScore',
  },
  {
    id: 'communication',
    label: 'Komunikasi & Pemahaman',
    description: 'Kemampuan merespons dan menyampaikan makna secara jelas.',
    maxPoints: 100,
    scoreKey: 'communicationScore',
  },
];

type FlowStep = 'input' | 'review';

interface RubricAssessmentFormProps {
  criteria?: RubricCriterionConfig[];
  initialStudentName?: string;
  initialStudentCode?: string;
  initialRequestedLevel?: string;
  initialAssessmentTitle?: string;
  onSaveAssessment?: (payload: RubricAssessmentPayload) => Promise<void> | void;
}

function createInitialScores(criteria: RubricCriterionConfig[]): Record<string, number> {
  return criteria.reduce<Record<string, number>>((acc, item) => {
    acc[item.id] = 75;
    return acc;
  }, {});
}

function clampScore(value: number, maxPoints: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(maxPoints, Math.round(value * 10) / 10));
}

export function RubricAssessmentForm({
  criteria = DEFAULT_CRITERIA,
  initialStudentName = '',
  initialStudentCode = '',
  initialRequestedLevel = 'HSK 1',
  initialAssessmentTitle = 'Evaluasi Akademik & Penempatan Level',
  onSaveAssessment,
}: RubricAssessmentFormProps) {
  const [step, setStep] = useState<FlowStep>('input');

  // 1. Identitas & Nilai Akademik Siswa
  const [studentName, setStudentName] = useState(initialStudentName);
  const [studentCode, setStudentCode] = useState(initialStudentCode);
  const [requestedLevel, setRequestedLevel] = useState(initialRequestedLevel);
  const [assessmentTitle, setAssessmentTitle] = useState(initialAssessmentTitle);
  const [performanceNotes, setPerformanceNotes] = useState('');
  const [scores, setScores] = useState<Record<string, number>>(() =>
    createInitialScores(criteria),
  );

  // 2. Hasil Analisis AI & Pemeriksaan Admin/Laoshi
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AiPredictionResult | null>(null);
  const [teacherEvaluation, setTeacherEvaluation] = useState('');
  const [finalLevel, setFinalLevel] = useState(initialRequestedLevel);
  const [isEditingManual, setIsEditingManual] = useState(false);

  // 3. Penyimpanan ke Database / Manajemen Siswa
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const maxTotalScore = useMemo(
    () => criteria.reduce((sum, item) => sum + item.maxPoints, 0),
    [criteria],
  );

  const totalScore = useMemo(
    () =>
      Math.round(
        criteria.reduce(
          (sum, item) => sum + clampScore(scores[item.id] ?? 0, item.maxPoints),
          0,
        ) * 10,
      ) / 10,
    [criteria, scores],
  );

  function handleScoreChange(criterionId: string, maxPoints: number, rawValue: string) {
    setSavedNotice(null);
    setErrorMsg(null);
    const parsed = rawValue === '' ? 0 : clampScore(Number(rawValue), maxPoints);
    setScores((prev) => ({ ...prev, [criterionId]: parsed }));
  }

  function buildLocalEvaluationDraft(avgScore: number): {
    suggestedLevel: string;
    evaluationText: string;
  } {
    const suggestedLevel =
      avgScore >= 85
        ? `${requestedLevel || 'Level'} (Lanjutan)`
        : avgScore >= 65
          ? requestedLevel || 'HSK 1'
          : 'Penguatan Dasar';

    const evaluationText = [
      `Rata-rata nilai rubrik: ${avgScore.toFixed(1)}/100 (Total ${totalScore}/${maxTotalScore}).`,
      performanceNotes.trim() ? `Catatan performa: ${performanceNotes.trim()}.` : '',
      'Saran evaluasi awal AI: tinjau kembali ketepatan nada dan kelancaran percakapan sebelum menetapkan keputusan akhir.',
    ]
      .filter(Boolean)
      .join(' ');

    return { suggestedLevel, evaluationText };
  }

  // Alur: Data Dikirim ke AI -> AI Menganalisis Nilai -> AI Menghasilkan Evaluasi dan Rekomendasi -> Admin Memeriksa Hasil
  async function handleSendToAiAndReview() {
    setErrorMsg(null);
    setSavedNotice(null);

    if (!studentName.trim()) {
      setErrorMsg('Nama siswa wajib diisi sebelum mengirim data ke AI.');
      return;
    }

    setAnalyzing(true);
    try {
      const avgScore = criteria.length > 0 ? totalScore / criteria.length : 0;
      const localDraft = buildLocalEvaluationDraft(avgScore);

      let prediction: AiPredictionResult | null = null;
      try {
        prediction = await assessmentsService.predictLevel({
          requestedLevel: requestedLevel.trim() || 'HSK 1',
          pronunciationScore: scores.pronunciation ?? Math.round(avgScore),
          fluencyScore: scores.fluency ?? Math.round(avgScore),
          grammarScore: scores.grammar ?? Math.round(avgScore),
          vocabScore: scores.vocab ?? Math.round(avgScore),
          toneScore: scores.tone ?? Math.round(avgScore),
          communicationScore: scores.communication ?? Math.round(avgScore),
        });
      } catch {
        prediction = null;
      }

      setAiResult(prediction);
      const recommendedLevel =
        prediction?.modelSuggestedLevel || localDraft.suggestedLevel;
      setFinalLevel(recommendedLevel);

      const aiSummary = prediction?.aiMessage
        ? `${localDraft.evaluationText} | Pesan AI: ${prediction.aiMessage}`
        : localDraft.evaluationText;
      setTeacherEvaluation(aiSummary);

      setIsEditingManual(false);
      setStep('review');
    } finally {
      setAnalyzing(false);
    }
  }

  // Keputusan "Tidak" -> Edit Data atau Evaluasi
  function handleMarkNotSuitable() {
    setSavedNotice(null);
    setIsEditingManual(true);
  }

  // Keputusan "Ya" -> Simpan ke Database -> Data Masuk Manajemen Siswa
  async function handleConfirmAndSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(null);

    if (!studentName.trim()) {
      setErrorMsg('Nama siswa wajib diisi sebelum menyimpan ke database.');
      return;
    }

    const payload: RubricAssessmentPayload = {
      studentName: studentName.trim(),
      studentCode: studentCode.trim(),
      requestedLevel: requestedLevel.trim() || 'HSK 1',
      assessmentTitle: assessmentTitle.trim() || 'Evaluasi Akademik',
      performanceNotes: performanceNotes.trim(),
      teacherEvaluation: teacherEvaluation.trim(),
      finalLevel: finalLevel.trim() || requestedLevel.trim() || 'HSK 1',
      scores,
      totalScore,
      maxTotalScore,
      aiPrediction: aiResult,
    };

    setSaving(true);
    try {
      await onSaveAssessment?.(payload);
      setSavedNotice(
        `Data dan evaluasi ${payload.studentName} (Level Final: ${payload.finalLevel}, Skor: ${payload.totalScore}/${payload.maxTotalScore}) telah disimpan ke database dan masuk ke Manajemen Siswa.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data ke database.',
      );
    } finally {
      setSaving(false);
    }
  }

  function handleResetAll() {
    setStep('input');
    setStudentName(initialStudentName);
    setStudentCode(initialStudentCode);
    setRequestedLevel(initialRequestedLevel);
    setAssessmentTitle(initialAssessmentTitle);
    setPerformanceNotes('');
    setScores(createInitialScores(criteria));
    setAiResult(null);
    setTeacherEvaluation('');
    setFinalLevel(initialRequestedLevel);
    setIsEditingManual(false);
    setSavedNotice(null);
    setErrorMsg(null);
  }

  return (
    <div className="space-y-5">
      {/* Indikator Tahap Sesuai Alur */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div
          className={`rounded-xl border p-3.5 text-sm ${
            step === 'input'
              ? 'border-primary bg-primary/5 font-semibold text-primary'
              : 'bg-card text-muted-foreground'
          }`}
        >
          <div className="text-xs uppercase tracking-wider opacity-75">Tahap 1</div>
          <div>Input Identitas & Nilai Akademik</div>
        </div>

        <div
          className={`rounded-xl border p-3.5 text-sm ${
            step === 'review' && isEditingManual
              ? 'border-amber-500 bg-amber-50/60 font-semibold text-amber-900'
              : step === 'review'
                ? 'border-primary bg-primary/5 font-semibold text-primary'
                : 'bg-card text-muted-foreground'
          }`}
        >
          <div className="text-xs uppercase tracking-wider opacity-75">Tahap 2</div>
          <div>Analisis AI & Pemeriksaan Admin</div>
        </div>

        <div className="rounded-xl border bg-card p-3.5 text-sm text-muted-foreground">
          <div className="text-xs uppercase tracking-wider opacity-75">Tahap 3</div>
          <div>Simpan Database & Manajemen Siswa</div>
        </div>
      </div>

      {errorMsg && (
        <Alert variant="destructive">
          <AlertTitle>Perhatian</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {savedNotice && (
        <Alert>
          <CheckCircle2 className="size-4" />
          <AlertTitle>Tersimpan ke Database</AlertTitle>
          <AlertDescription>{savedNotice}</AlertDescription>
        </Alert>
      )}

      {/* TAHAP 1: MULAI INPUT SISWA -> IDENTITAS -> NILAI AKADEMIK -> KIRIM KE AI */}
      {step === 'input' && (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">
                1. Mulai Input Siswa — Identitas & Nilai Akademik
              </CardTitle>
              <CardDescription>
                Lengkapi data siswa dan nilai rubrik akademik, lalu kirim ke AI untuk menghasilkan evaluasi dan rekomendasi awal.
              </CardDescription>
            </div>
            <div className="rounded-xl border bg-muted/40 px-4 py-2 text-right">
              <div className="text-xs text-muted-foreground">Total Nilai Rubrik</div>
              <div className="text-xl font-bold tabular-nums text-primary">
                {totalScore}{' '}
                <span className="text-xs font-normal text-muted-foreground">
                  / {maxTotalScore}
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <label htmlFor="ai-flow-student-name" className="text-xs font-semibold">
                  Nama Siswa *
                </label>
                <input
                  id="ai-flow-student-name"
                  type="text"
                  placeholder="Nama lengkap siswa"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-flow-student-code" className="text-xs font-semibold">
                  Kode / ID Siswa
                </label>
                <input
                  id="ai-flow-student-code"
                  type="text"
                  placeholder="Contoh: STD-2026-01"
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-flow-level" className="text-xs font-semibold">
                  Level Diminta / Target
                </label>
                <input
                  id="ai-flow-level"
                  type="text"
                  placeholder="Contoh: HSK 1 / Shuo 2"
                  value={requestedLevel}
                  onChange={(e) => setRequestedLevel(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-flow-title" className="text-xs font-semibold">
                  Jenis / Judul Penilaian
                </label>
                <input
                  id="ai-flow-title"
                  type="text"
                  placeholder="Contoh: Pre-test / Ujian Akhir"
                  value={assessmentTitle}
                  onChange={(e) => setAssessmentTitle(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="ai-flow-notes" className="text-xs font-semibold">
                Catatan Hasil Belajar / Jawaban Siswa
              </label>
              <textarea
                id="ai-flow-notes"
                rows={2}
                placeholder="Ringkasan hasil tes, kekuatan, atau bagian yang perlu diperbaiki siswa..."
                value={performanceNotes}
                onChange={(e) => setPerformanceNotes(e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Input Nilai Akademik per Kriteria
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {criteria.map((item) => (
                  <div key={item.id} className="rounded-xl border p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold">{item.label}</div>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                      <Badge variant="outline">Maks {item.maxPoints}</Badge>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={item.maxPoints}
                      step={0.5}
                      value={scores[item.id] ?? 0}
                      onChange={(e) =>
                        handleScoreChange(item.id, item.maxPoints, e.target.value)
                      }
                      className="w-full rounded-lg border bg-background px-3 py-1.5 text-sm font-semibold tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <Button type="button" variant="outline" size="sm" onClick={handleResetAll}>
                <RotateCcw className="size-4" />
                Reset
              </Button>

              <Button
                type="button"
                disabled={analyzing || studentName.trim().length === 0}
                onClick={() => void handleSendToAiAndReview()}
              >
                {analyzing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                {analyzing
                  ? 'AI Menganalisis Nilai...'
                  : 'Kirim ke AI & Analisis Nilai'}
                {!analyzing && <ArrowRight className="size-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAHAP 2 & 3: HASIL EVALUASI & REKOMENDASI AI -> ADMIN MEMERIKSA -> YA / TIDAK -> SIMPAN */}
      {step === 'review' && (
        <form onSubmit={(e) => void handleConfirmAndSave(e)} className="space-y-5">
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-lg">
                    2. Evaluasi & Rekomendasi AI — Pemeriksaan Admin
                  </CardTitle>
                  <Badge variant="secondary">
                    <UserCheck className="mr-1 size-3.5" />
                    Admin Memeriksa Hasil
                  </Badge>
                </div>
                <CardDescription>
                  Siswa: <strong className="text-foreground">{studentName}</strong>
                  {studentCode ? ` (${studentCode})` : ''} • Total Nilai:{' '}
                  <strong className="text-foreground tabular-nums">
                    {totalScore}/{maxTotalScore}
                  </strong>
                </CardDescription>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep('input')}
              >
                <ArrowLeft className="size-4" />
                Kembali ke Input Nilai
              </Button>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Hasil Rekomendasi AI */}
              <div className="rounded-xl border bg-muted/40 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Rekomendasi & Analisis AI
                  </span>
                  <Badge variant="outline">
                    Rekomendasi Level: {aiResult?.modelSuggestedLevel ?? finalLevel}
                  </Badge>
                </div>
                <p className="text-sm leading-relaxed">
                  {aiResult?.aiMessage ||
                    'AI telah menyusun draf evaluasi berdasarkan nilai rubrik dan catatan performa siswa.'}
                </p>
              </div>

              {/* Keputusan Pemeriksaan: Hasil Sesuai? (Tidak -> Edit Data/Evaluasi | Ya -> Simpan) */}
              <div className="rounded-xl border p-4 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-semibold">
                      Apakah hasil evaluasi & rekomendasi sudah sesuai?
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Pilih <span className="font-semibold text-foreground">Tidak</span> untuk mengedit nilai/evaluasi sebelum disimpan, atau{' '}
                      <span className="font-semibold text-foreground">Ya</span> untuk menyimpan ke database.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant={isEditingManual ? 'default' : 'outline'}
                      size="sm"
                      onClick={handleMarkNotSuitable}
                    >
                      <Edit3 className="size-4" />
                      Tidak (Edit Data / Evaluasi)
                    </Button>
                    <Button
                      type="button"
                      variant={!isEditingManual ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setIsEditingManual(false)}
                    >
                      <CheckCircle2 className="size-4" />
                      Ya (Sudah Sesuai)
                    </Button>
                  </div>
                </div>

                {/* Form Edit Data atau Evaluasi (aktif saat mode edit atau saat admin menyesuaikan keputusan akhir) */}
                <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="final-level-input" className="text-xs font-semibold">
                      Level Keputusan Akhir (Masuk Manajemen Siswa)
                    </label>
                    <input
                      id="final-level-input"
                      type="text"
                      value={finalLevel}
                      onChange={(e) => setFinalLevel(e.target.value)}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm font-semibold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">
                      Penyesuaian Cepat Nilai Kriteria (Jika Pilih "Tidak")
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {criteria.slice(0, 3).map((c) => (
                        <div key={c.id} className="space-y-0.5">
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {c.label}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={c.maxPoints}
                            step={0.5}
                            value={scores[c.id] ?? 0}
                            onChange={(e) =>
                              handleScoreChange(c.id, c.maxPoints, e.target.value)
                            }
                            className="w-full rounded-lg border bg-background px-2 py-1 text-xs font-semibold tabular-nums"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="teacher-evaluation-area" className="text-xs font-semibold">
                    Evaluasi & Catatan Akhir Siswa
                  </label>
                  <textarea
                    id="teacher-evaluation-area"
                    rows={3}
                    value={teacherEvaluation}
                    onChange={(e) => setTeacherEvaluation(e.target.value)}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                  />
                </div>

                {isEditingManual && (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={analyzing}
                      onClick={() => void handleSendToAiAndReview()}
                    >
                      {analyzing ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Sparkles className="size-4" />
                      )}
                      Analisis Ulang Setelah Diedit
                    </Button>
                  </div>
                )}
              </div>

              {/* Aksi Simpan ke Database -> Data Masuk Manajemen Siswa */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <Button type="button" variant="ghost" size="sm" onClick={handleResetAll}>
                  <RotateCcw className="size-4" />
                  Mulai Input Siswa Baru
                </Button>

                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Database className="size-4" />
                  )}
                  {saving
                    ? 'Menyimpan ke Database...'
                    : 'Ya, Simpan ke Database & Manajemen Siswa'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  );
}