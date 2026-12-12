import React, { useState } from 'react';
import { assessmentsService } from '../../services/assessments/assessmentsService';
import type {
  AiPredictionResult,
  AssessmentTrack,
  AssessmentTypeValue,
  CreateAssessmentPayload,
  RubricScoresPayload,
} from '../../types/assessment.types';

interface RubricAssessmentFormProps {
  onSaveAssessment?: () => Promise<void> | void;
}

interface CriterionItem {
  key: keyof RubricScoresPayload;
  label: string;
  description: string;
}

const RUBRIC_CRITERIA: CriterionItem[] = [
  {
    key: 'pronunciationScore',
    label: 'Pelafalan (Pronunciation)',
    description: 'Ketepatan artikulasi konsonan dan vokal Mandarin.',
  },
  {
    key: 'toneScore',
    label: 'Nada (Tone / Shengdiao)',
    description: 'Ketepatan 4 nada dan perubahan nada saat berbicara.',
  },
  {
    key: 'fluencyScore',
    label: 'Kelancaran (Fluency)',
    description: 'Kelancaran penyampaian tanpa jeda berlebih.',
  },
  {
    key: 'grammarScore',
    label: 'Tata Bahasa (Grammar)',
    description: 'Ketepatan struktur kalimat dan partikel.',
  },
  {
    key: 'vocabScore',
    label: 'Kosakata (Vocabulary)',
    description: 'Ketepatan dan variasi kosakata sesuai level.',
  },
  {
    key: 'communicationScore',
    label: 'Komunikasi & Pemahaman',
    description: 'Kemampuan merespons dan menyampaikan makna secara jelas.',
  },
];

const INITIAL_SCORES: RubricScoresPayload = {
  pronunciationScore: 75,
  toneScore: 75,
  fluencyScore: 75,
  grammarScore: 75,
  vocabScore: 75,
  communicationScore: 75,
};

function clampScore(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export const RubricAssessmentForm: React.FC<RubricAssessmentFormProps> = ({
  onSaveAssessment,
}) => {
  const [studentId, setStudentId] = useState('');
  const [assessmentType, setAssessmentType] =
    useState<AssessmentTypeValue>('pretest_wawancara');
  const [track, setTrack] = useState<AssessmentTrack>('shuo');
  const [requestedLevel, setRequestedLevel] = useState('Shuo 2');
  const [finalLaoshiLevel, setFinalLaoshiLevel] = useState('');
  const [laoshiNotes, setLaoshiNotes] = useState('');
  const [scores, setScores] = useState<RubricScoresPayload>(INITIAL_SCORES);

  const [prediction, setPrediction] = useState<AiPredictionResult | null>(null);
  const [predicting, setPredicting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const averageScore =
    Math.round(
      ((scores.pronunciationScore +
        scores.toneScore +
        scores.fluencyScore +
        scores.grammarScore +
        scores.vocabScore +
        scores.communicationScore) /
        6) *
        10
    ) / 10;

  const handleScoreChange = (key: keyof RubricScoresPayload, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : clampScore(Number(rawValue));
    setScores((prev) => ({
      ...prev,
      [key]: parsed,
    }));
  };

  const handlePredict = async () => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setPredicting(true);
    try {
      const result = await assessmentsService.predictLevel({
        requestedLevel: requestedLevel.trim() || 'Shuo 1',
        ...scores,
      });
      setPrediction(result);
      if (result.modelSuggestedLevel && !finalLaoshiLevel.trim()) {
        setFinalLaoshiLevel(result.modelSuggestedLevel);
      }
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Gagal mendapatkan saran level AI.'
      );
    } finally {
      setPredicting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);

    if (!studentId.trim()) {
      setFeedbackError('ID Siswa wajib diisi sebelum menyimpan penilaian.');
      return;
    }

    setSaving(true);
    try {
      const payload: CreateAssessmentPayload = {
        studentId: studentId.trim(),
        assessmentType,
        track,
        requestedLevel: requestedLevel.trim(),
        modelSuggestedLevel: prediction?.modelSuggestedLevel ?? undefined,
        confidenceScore: prediction?.confidenceScore ?? undefined,
        finalLaoshiLevel: finalLaoshiLevel.trim() || null,
        laoshiNotes: laoshiNotes.trim() || null,
        ...scores,
      };
      await assessmentsService.create(payload);
      setFeedbackSuccess('Penilaian berhasil disimpan.');
      if (onSaveAssessment) {
        await onSaveAssessment();
      }
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Gagal menyimpan data penilaian.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      {/* Informasi Siswa & Jalur Penilaian */}
      <div className="rounded-xl border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">Informasi Penilaian</h2>
            <p className="text-xs text-muted-foreground">
              Lengkapi data siswa, jenis evaluasi, dan jalur level (Shuo / HSK).
            </p>
          </div>
          <div className="rounded-lg border bg-muted/40 px-3 py-1.5 text-xs font-medium tabular-nums">
            Rata-rata Rubrik: <span className="font-bold">{averageScore}</span> / 100
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col justify-between gap-1.5">
            <label htmlFor="student-id" className="text-xs font-medium">
              ID Siswa
            </label>
            <input
              id="student-id"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Contoh: STD-001"
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            />
          </div>

          <div className="flex flex-col justify-between gap-1.5">
            <label htmlFor="assessment-type" className="text-xs font-medium">
              Jenis Penilaian
            </label>
            <select
              id="assessment-type"
              value={assessmentType}
              onChange={(e) => setAssessmentType(e.target.value as AssessmentTypeValue)}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            >
              <option value="pretest_wawancara">Pre-test Wawancara</option>
              <option value="nilai_akhir_kelas">Nilai Akhir Kelas</option>
            </select>
          </div>

          <div className="flex flex-col justify-between gap-1.5">
            <label htmlFor="assessment-track" className="text-xs font-medium">
              Jalur Evaluasi
            </label>
            <select
              id="assessment-track"
              value={track}
              onChange={(e) => setTrack(e.target.value as AssessmentTrack)}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            >
              <option value="shuo">Shuo (1 - 5)</option>
              <option value="hsk">HSK</option>
            </select>
          </div>

          <div className="flex flex-col justify-between gap-1.5">
            <label htmlFor="requested-level" className="text-xs font-medium">
              Level Diminta
            </label>
            <input
              id="requested-level"
              type="text"
              value={requestedLevel}
              onChange={(e) => setRequestedLevel(e.target.value)}
              placeholder="Contoh: Shuo 2 atau HSK 3"
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Input Nilai Akademik Per Kriteria (Sejajar) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Input Nilai Akademik Per Kriteria
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {RUBRIC_CRITERIA.map((item) => {
            const inputId = `rubric-${item.key}`;
            return (
              <div
                key={item.key}
                className="flex h-full flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <label
                      htmlFor={inputId}
                      className="text-sm font-semibold leading-5"
                    >
                      {item.label}
                    </label>
                    <span className="shrink-0 rounded-md border bg-muted/50 px-2 py-0.5 text-xs font-medium tabular-nums">
                      Maks 100
                    </span>
                  </div>
                  <p className="min-h-[2.5rem] text-xs leading-5 text-muted-foreground">
                    {item.description}
                  </p>
                </div>

                <input
                  id={inputId}
                  type="number"
                  min={0}
                  max={100}
                  value={scores[item.key]}
                  onChange={(e) => handleScoreChange(item.key, e.target.value)}
                  className="mt-auto h-10 w-full rounded-lg border bg-background px-3 text-sm tabular-nums"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Saran Level AI & Keputusan Final Laoshi */}
      <div className="space-y-4 rounded-xl border bg-card p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">Saran AI &amp; Keputusan Laoshi</h2>
            <p className="text-xs text-muted-foreground">
              Saran sistem bersifat rekomendasi; keputusan akhir tetap ditentukan Laoshi.
            </p>
          </div>
          <button
            type="button"
            disabled={predicting}
            onClick={() => void handlePredict()}
            className="h-10 shrink-0 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted/50 disabled:opacity-50"
          >
            {predicting ? 'Menghitung Saran AI...' : 'Hitung Saran Level AI'}
          </button>
        </div>

        {prediction && (
          <div className="space-y-1 rounded-lg border bg-muted/40 p-3.5 text-sm">
            <div className="font-semibold">
              Rekomendasi: {prediction.modelSuggestedLevel} • Skor Total: {prediction.totalScore} • Kategori: {prediction.kategori}
            </div>
            <p className="text-xs text-muted-foreground">
              Model: {prediction.model} ({prediction.aiStatus}) — {prediction.aiMessage}
            </p>
            {prediction.catatan && (
              <p className="text-xs text-muted-foreground">Catatan: {prediction.catatan}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col justify-between gap-1.5">
            <label htmlFor="final-laoshi-level" className="text-xs font-medium">
              Level Final Keputusan Laoshi
            </label>
            <input
              id="final-laoshi-level"
              type="text"
              value={finalLaoshiLevel}
              onChange={(e) => setFinalLaoshiLevel(e.target.value)}
              placeholder="Contoh: Shuo 2"
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            />
          </div>

          <div className="flex flex-col justify-between gap-1.5">
            <label htmlFor="assessment-notes" className="text-xs font-medium">
              Catatan Evaluasi Laoshi
            </label>
            <input
              id="assessment-notes"
              type="text"
              value={laoshiNotes}
              onChange={(e) => setLaoshiNotes(e.target.value)}
              placeholder="Catatan tambahan untuk siswa atau validasi"
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            />
          </div>
        </div>
      </div>

      {feedbackError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive">
          {feedbackError}
        </div>
      )}

      {feedbackSuccess && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
          {feedbackSuccess}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            setScores(INITIAL_SCORES);
            setPrediction(null);
            setFinalLaoshiLevel('');
            setLaoshiNotes('');
            setFeedbackError(null);
            setFeedbackSuccess(null);
          }}
          className="h-10 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted/50"
        >
          Reset Nilai
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Penilaian'}
        </button>
      </div>
    </form>
  );
};

export default RubricAssessmentForm;