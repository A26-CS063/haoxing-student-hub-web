import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronsUpDown,
  GraduationCap,
  Loader2,
  Save,
  Search,
  Sparkles,
  Target,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { StatusBadge, type StatusTone } from '@/components/portal/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAssessmentMutations } from '@/hooks/queries/useAssessmentsQueries';
import { useStudentsListQuery } from '@/hooks/queries/useStudentsQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getErrorMessage } from '@/lib/api/apiError';
import { cn } from '@/lib/utils';
import type { AiEvaluationStatus, AiPredictionResult, AssessmentTypeValue } from '@/types/assessment.types';

type PredictionMode = 'level' | 'hsk';

type Phase = 'idle' | 'validating' | 'sending' | 'waiting' | 'composing' | 'done';

interface LevelRecommendationProps {
  onUse?: (level: string) => void;
  onSaved?: () => void;
}

const RUBRIC_FIELDS = [
  { name: 'pelafalan', label: 'Pelafalan' },
  { name: 'kelancaran', label: 'Kelancaran' },
  { name: 'tata_bahasa', label: 'Tata bahasa' },
  { name: 'kosakata', label: 'Kosakata' },
  { name: 'nada', label: 'Nada' },
  { name: 'komunikasi', label: 'Komunikasi' },
] as const;

const MODE_META: Record<PredictionMode, { title: string; description: string; icon: LucideIcon }> = {
  level: {
    title: 'Predict Level (Shuo)',
    description: 'Cek kecocokan skor dengan level Shuo yang diminta (1 sampai 5).',
    icon: Target,
  },
  hsk: {
    title: 'Predict HSK',
    description: 'Prediksi tingkat HSK dari enam skor rubrik penilaian.',
    icon: GraduationCap,
  },
};

const ANALYSIS_STEPS: readonly { label: string }[] = [
  { label: 'Memvalidasi skor rubrik' },
  { label: 'Mengirim data ke layanan AI' },
  { label: 'Model sedang menganalisis' },
  { label: 'Menyusun rekomendasi' },
];

const PHASE_ORDER: readonly Phase[] = ['validating', 'sending', 'waiting', 'composing', 'done'];

const STEP_MS = 650;

const DONE_HOLD_MS = 500;

const SLOW_AFTER_MS = 8_000;

const scoreFieldSchema = z.coerce
  .number({ message: 'Nilai harus berupa angka.' })
  .min(0, 'Nilai minimal 0.')
  .max(100, 'Nilai maksimal 100.');

const predictionFormSchema = z
  .object({
    predictionMode: z.enum(['level', 'hsk']),
    level_diminta: z
      .union([
        z.coerce.number().int('Harus bilangan bulat.').min(1, 'Minimal level 1.').max(5, 'Maksimal level 5.'),
        z.nan(),
      ])
      .optional(),
    pelafalan: scoreFieldSchema,
    kelancaran: scoreFieldSchema,
    tata_bahasa: scoreFieldSchema,
    kosakata: scoreFieldSchema,
    nada: scoreFieldSchema,
    komunikasi: scoreFieldSchema,
  })
  .superRefine((values, context) => {
    if (values.predictionMode === 'level') {
      if (typeof values.level_diminta !== 'number' || Number.isNaN(values.level_diminta)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['level_diminta'],
          message: 'Level diminta wajib diisi (1-5).',
        });
      }
    }
  });

type PredictionFormValues = z.infer<typeof predictionFormSchema>;

const AI_STATUS_META: Record<AiEvaluationStatus, { label: string; tone: StatusTone }> = {
  live: { label: 'AI Live', tone: 'success' },
  fallback: { label: 'Fallback', tone: 'warning' },
  skipped: { label: 'Skipped', tone: 'neutral' },
};

function formatProbabilityPercentage(probability: number): number {
  if (probability <= 1) {
    return Math.round(probability * 100);
  }
  return Math.round(probability);
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));

const toSliderValue = (value: number): number => (Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0);

const firstSliderValue = (next: number | readonly number[]): number | undefined =>
  typeof next === 'number' ? next : next[0];

interface AnalysisOverlayProps {
  phase: Phase;
  slow: boolean;
  modeTitle: string;
}

function AnalysisOverlay({ phase, slow, modeTitle }: AnalysisOverlayProps) {
  if (phase === 'idle') return null;

  const current = PHASE_ORDER.indexOf(phase);
  const percent = Math.round((current / ANALYSIS_STEPS.length) * 100);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-title"
      className="animate-in fade-in fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm duration-200"
    >
      <Card className="w-full max-w-sm gap-5 py-6 shadow-2xl">
        <CardHeader className="gap-2">
          <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
            <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
            analisis-ai
          </span>
          <CardTitle id="analysis-title" className="font-heading text-xl font-medium tracking-tight">
            Menganalisis penilaian
          </CardTitle>
          <CardDescription>{modeTitle}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <ol className="flex flex-col gap-3.5" aria-live="polite">
            {ANALYSIS_STEPS.map((step, index) => {
              const isDone = index < current;
              const isActive = index === current;
              return (
                <li key={step.label} className="flex items-center gap-3 text-sm">
                  {isDone ? (
                    <span className="bg-primary text-primary-foreground animate-in zoom-in-50 flex size-5 shrink-0 items-center justify-center rounded-full duration-300">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                  ) : isActive ? (
                    <Spinner className="size-5 shrink-0" />
                  ) : (
                    <span
                      className="border-muted-foreground/40 size-5 shrink-0 rounded-full border border-dashed"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={cn(
                      'transition-colors duration-300',
                      isDone && 'text-muted-foreground',
                      isActive && 'text-foreground shimmer font-medium',
                      !isDone && !isActive && 'text-muted-foreground/60',
                    )}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <Progress value={percent} className="h-1" />

          {slow && (
            <p className="text-muted-foreground text-xs" role="status">
              Layanan AI sedang bangun, ini bisa memakan waktu sampai satu menit. Mohon tunggu.
            </p>
          )}
        </CardContent>
      </Card>
    </div>,
    document.body,
  );
}

interface ProbabilityRowProps {
  label: string;
  percentage: number;
}

function ProbabilityRow({ label, percentage }: ProbabilityRowProps) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setShown(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <li className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-sm">
      <span className="truncate">{label}</span>
      <Progress value={shown ? Math.min(100, Math.max(0, percentage)) : 0} className="h-1.5" />
      <span className="text-muted-foreground text-right font-mono text-xs tabular-nums">{percentage}%</span>
    </li>
  );
}

export function LevelRecommendation({ onUse, onSaved }: LevelRecommendationProps) {
  const [predictionMode, setPredictionMode] = useState<PredictionMode | null>(null);
  const [predictionResult, setPredictionResult] = useState<AiPredictionResult | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStudentLabel, setSelectedStudentLabel] = useState('');
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [assessmentType, setAssessmentType] = useState<AssessmentTypeValue>('pretest_wawancara');
  const [finalLaoshiLevel, setFinalLaoshiLevel] = useState('');
  const [laoshiNotes, setLaoshiNotes] = useState('');

  const [phase, setPhase] = useState<Phase>('idle');
  const [slow, setSlow] = useState(false);

  const runRef = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);

  const debouncedStudentSearch = useDebouncedValue(studentSearch, 250);
  const studentsQuery = useStudentsListQuery({
    search: debouncedStudentSearch.trim() || undefined,
    page: 1,
    pageSize: 20,
  });

  const { predictLevel, predictHsk, createAssessment } = useAssessmentMutations();

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<PredictionFormValues>({
    resolver: zodResolver(predictionFormSchema),
    defaultValues: {
      predictionMode: 'level',
      level_diminta: 3,
      pelafalan: 85,
      kelancaran: 80,
      tata_bahasa: 78,
      kosakata: 82,
      nada: 84,
      komunikasi: 88,
    },
  });

  const scores = watch();
  const averageScore =
    RUBRIC_FIELDS.reduce((sum, { name }) => sum + toSliderValue(scores[name]), 0) / RUBRIC_FIELDS.length;
  const selectedLevel = typeof scores.level_diminta === 'number' ? scores.level_diminta : null;

  useEffect(
    () => () => {
      runRef.current += 1;
    },
    [],
  );

  useEffect(() => {
    if (predictionResult) {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [predictionResult]);

  function handleModeChange(nextMode: PredictionMode | null) {
    runRef.current += 1;
    setPhase('idle');
    setSlow(false);
    setPredictionMode(nextMode);
    setValue('predictionMode', nextMode ?? 'level');
    clearErrors('level_diminta');
    setPredictionResult(null);
    setRequestError(null);
  }

  async function onSubmit(values: PredictionFormValues) {
    setRequestError(null);
    setPredictionResult(null);

    const runId = ++runRef.current;
    const isCurrent = () => runRef.current === runId;

    const rubricScores = {
      pelafalan: values.pelafalan,
      kelancaran: values.kelancaran,
      tata_bahasa: values.tata_bahasa,
      kosakata: values.kosakata,
      nada: values.nada,
      komunikasi: values.komunikasi,
    };

    const slowTimer = window.setTimeout(() => {
      if (isCurrent()) setSlow(true);
    }, SLOW_AFTER_MS);

    const request =
      values.predictionMode === 'level'
        ? predictLevel.mutateAsync({
            level_diminta: values.level_diminta ?? 1,
            ...rubricScores,
          })
        : predictHsk.mutateAsync(rubricScores);

    const intro = (async () => {
      setPhase('validating');
      await sleep(STEP_MS);
      if (!isCurrent()) return;
      setPhase('sending');
      await sleep(STEP_MS);
      if (!isCurrent()) return;
      setPhase('waiting');
    })();

    try {
      const response = await request;

      await intro;
      if (!isCurrent()) return;
      setPhase('composing');
      await sleep(STEP_MS);
      if (!isCurrent()) return;
      setPhase('done');
      await sleep(DONE_HOLD_MS);
      if (!isCurrent()) return;

      setPredictionResult(response);
      if (response.modelSuggestedLevel && !finalLaoshiLevel.trim()) {
        setFinalLaoshiLevel(response.modelSuggestedLevel);
      }
      toast.success(
        values.predictionMode === 'level'
          ? 'Prediksi level Shuo berhasil dihitung.'
          : 'Prediksi level HSK berhasil dihitung.',
      );
    } catch (error: unknown) {
      if (!isCurrent()) return;
      setRequestError(getErrorMessage(error, 'Rekomendasi gagal. Silakan isi level secara manual.'));
    } finally {
      window.clearTimeout(slowTimer);

      if (isCurrent()) {
        setPhase('idle');
        setSlow(false);
        runRef.current += 1;
      }
    }
  }

  async function handleSaveAssessment() {
    if (!selectedStudentId) {
      toast.error('Pilih siswa terlebih dahulu sebelum menyimpan penilaian.');
      return;
    }
    const currentTrack = predictionMode ?? 'level';
    const currentValues = watch();

    await createAssessment.mutateAsync({
      studentId: selectedStudentId,
      assessmentType,
      track: currentTrack === 'level' ? 'shuo' : 'hsk',
      requestedLevel: currentTrack === 'level' ? (currentValues.level_diminta ?? 3) : 'HSK',
      pronunciationScore: toSliderValue(currentValues.pelafalan),
      fluencyScore: toSliderValue(currentValues.kelancaran),
      grammarScore: toSliderValue(currentValues.tata_bahasa),
      vocabScore: toSliderValue(currentValues.kosakata),
      toneScore: toSliderValue(currentValues.nada),
      communicationScore: toSliderValue(currentValues.komunikasi),
      modelSuggestedLevel: predictionResult?.modelSuggestedLevel ?? null,
      confidenceScore: predictionResult?.confidenceScore ?? null,
      finalLaoshiLevel: finalLaoshiLevel.trim() || null,
      laoshiNotes: laoshiNotes.trim() || null,
      isValidated: Boolean(finalLaoshiLevel.trim()),
    });

    onSaved?.();
  }

  const probabilityEntries = predictionResult
    ? Object.entries(predictionResult.probabilitas ?? {}).sort(
        (firstEntry, secondEntry) => secondEntry[1] - firstEntry[1],
      )
    : [];

  const aiStatusMeta = predictionResult ? AI_STATUS_META[predictionResult.aiStatus] : null;
  const modeMeta = predictionMode ? MODE_META[predictionMode] : null;
  const isAnalyzing = phase !== 'idle';

  return (
    <>
      <Card className="gap-0 overflow-hidden rounded-none py-0 shadow-none">
        <CardHeader className="gap-2 border-b py-5">
          <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
            <span className="bg-primary size-1.5" aria-hidden="true" />
            uji-coba
          </span>
          <CardTitle className="font-heading flex items-center gap-2 text-xl font-medium tracking-tight">
            Rekomendasi level
          </CardTitle>
          <CardDescription>
            {predictionMode === null
              ? 'Pilih jenis prediksi yang ingin dijalankan.'
              : 'Isi enam skor rubrik, lalu biarkan AI menghitung rekomendasinya.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6 py-6">
          {predictionMode === null && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(MODE_META) as PredictionMode[]).map((mode) => {
                const meta = MODE_META[mode];
                const Icon = meta.icon;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleModeChange(mode)}
                    className="group hover:border-primary/50 hover:bg-muted/40 focus-visible:ring-ring/50 flex flex-col gap-4 border p-5 text-left transition-colors outline-none focus-visible:ring-[3px]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="bg-muted/50 text-primary group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary flex size-10 items-center justify-center rounded-lg border transition-colors">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <ArrowRight
                        className="text-muted-foreground group-hover:text-foreground size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-heading text-lg font-medium tracking-tight">{meta.title}</p>
                      <p className="text-muted-foreground text-sm leading-relaxed">{meta.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {predictionMode !== null && modeMeta && (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
              <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-primary bg-background flex size-8 items-center justify-center rounded-md border">
                    <modeMeta.icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm leading-tight font-medium">{modeMeta.title}</p>
                    <p className="text-muted-foreground text-xs">{modeMeta.description}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground rounded-none"
                  disabled={isAnalyzing}
                  onClick={() => handleModeChange(null)}
                >
                  <ArrowLeft className="size-4" />
                  Ganti mode
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="assess-student">Siswa (untuk simpan penilaian)</FieldLabel>
                  <Popover open={studentPickerOpen} onOpenChange={setStudentPickerOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        id="assess-student"
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={studentPickerOpen}
                        className="h-9 w-full justify-between rounded-none px-3 font-normal"
                      >
                        <span className={cn('truncate', !selectedStudentId && 'text-muted-foreground')}>
                          {selectedStudentLabel || 'Cari & pilih siswa...'}
                        </span>
                        <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-(--radix-popover-trigger-width) rounded-none p-0" align="start">
                      <div className="flex items-center border-b px-3">
                        <Search className="text-muted-foreground mr-2 size-4 shrink-0" />
                        <Input
                          value={studentSearch}
                          onChange={(event) => setStudentSearch(event.target.value)}
                          placeholder="Ketik nama, kode, atau WA..."
                          className="h-9 rounded-none border-0 px-0 shadow-none focus-visible:ring-0"
                        />
                      </div>
                      <div className="max-h-56 overflow-y-auto p-1">
                        {studentsQuery.isLoading ? (
                          <div className="text-muted-foreground px-3 py-4 text-center text-xs">Memuat siswa...</div>
                        ) : (studentsQuery.data?.items ?? []).length === 0 ? (
                          <div className="text-muted-foreground px-3 py-4 text-center text-xs">
                            Siswa tidak ditemukan.
                          </div>
                        ) : (
                          (studentsQuery.data?.items ?? []).map((student) => {
                            const label = `${student.fullName} (${student.studentCode || student.studentId})`;
                            const isSelected = selectedStudentId === student.studentId;
                            return (
                              <button
                                key={student.studentId}
                                type="button"
                                onClick={() => {
                                  setSelectedStudentId(student.studentId);
                                  setSelectedStudentLabel(label);
                                  setStudentPickerOpen(false);
                                }}
                                className={cn(
                                  'hover:bg-accent hover:text-accent-foreground flex w-full items-center justify-between px-2.5 py-2 text-left text-sm',
                                  isSelected && 'bg-accent/60 font-medium',
                                )}
                              >
                                <span className="truncate">{label}</span>
                                {isSelected && <Check className="text-primary size-4 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                </Field>

                <Field>
                  <FieldLabel htmlFor="assess-type">Jenis Penilaian</FieldLabel>
                  <Select
                    value={assessmentType}
                    onValueChange={(value) => setAssessmentType(value as AssessmentTypeValue)}
                  >
                    <SelectTrigger id="assess-type" className="w-full rounded-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-none">
                      <SelectItem value="pretest_wawancara" className="rounded-none">
                        Pre-test Wawancara
                      </SelectItem>
                      <SelectItem value="nilai_akhir_kelas" className="rounded-none">
                        Nilai Akhir Kelas
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              {predictionMode === 'level' && (
                <Field data-invalid={!!errors.level_diminta}>
                  <FieldLabel id="level-diminta-label">Level diminta</FieldLabel>
                  <div role="radiogroup" aria-labelledby="level-diminta-label" className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((level) => {
                      const isSelected = selectedLevel === level;
                      return (
                        <Button
                          key={level}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          variant={isSelected ? 'default' : 'outline'}
                          className="h-11 rounded-lg font-mono text-base"
                          onClick={() => setValue('level_diminta', level, { shouldValidate: true })}
                        >
                          {level}
                        </Button>
                      );
                    })}
                  </div>
                  <FieldError errors={[errors.level_diminta]} />
                </Field>
              )}

              <div className="overflow-hidden rounded-xl border">
                <div className="-mr-px -mb-px grid sm:grid-cols-2 lg:grid-cols-3">
                  {RUBRIC_FIELDS.map(({ name, label }) => {
                    const fieldError = errors[name];
                    return (
                      <Field key={name} data-invalid={!!fieldError} className="gap-3 border-r border-b p-4">
                        <div className="flex items-center justify-between gap-3">
                          <FieldLabel htmlFor={name}>{label}</FieldLabel>

                          <Input
                            id={name}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={100}
                            placeholder="0"
                            aria-invalid={!!fieldError}
                            className="h-8 w-20 text-right font-mono text-sm"
                            {...register(name, { valueAsNumber: true })}
                          />
                        </div>

                        <Slider
                          min={0}
                          max={100}
                          step={1}
                          value={[toSliderValue(scores[name])]}
                          aria-label={`${label} (0 sampai 100)`}
                          onValueChange={(next) => {
                            const value = firstSliderValue(next);
                            if (value !== undefined) setValue(name, value, { shouldValidate: true });
                          }}
                        />
                        <FieldError errors={[fieldError]} />
                      </Field>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-muted-foreground font-mono text-xs">
                  Rata-rata skor <span className="text-foreground tabular-nums">{averageScore.toFixed(1)}</span> / 100
                </p>
                <Button type="submit" disabled={isAnalyzing} className="h-11 rounded-lg px-6 font-medium">
                  {predictionMode === 'level' ? 'Hitung Predict Level' : 'Hitung Predict HSK'}
                </Button>
              </div>
            </form>
          )}

          {requestError && (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>Rekomendasi belum tersedia</AlertTitle>
              <AlertDescription>{requestError}</AlertDescription>
            </Alert>
          )}

          {predictionResult && (
            <div
              ref={resultRef}
              className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-5 border-t pt-6 duration-500"
              role="status"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <span className="text-muted-foreground inline-flex items-center gap-2 font-mono text-xs">
                    <span className="bg-primary size-1.5 rounded-[2px]" aria-hidden="true" />
                    level-disarankan
                  </span>
                  <p className="font-heading text-5xl font-medium tracking-tighter">
                    {predictionResult.modelSuggestedLevel || '-'}
                  </p>
                </div>
                {aiStatusMeta && <StatusBadge tone={aiStatusMeta.tone}>{aiStatusMeta.label}</StatusBadge>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs font-normal">
                  Skor total {predictionResult.totalScore}
                </Badge>
                {predictionResult.confidenceScore !== null && (
                  <Badge variant="outline" className="font-mono text-xs font-normal">
                    Keyakinan {formatProbabilityPercentage(predictionResult.confidenceScore)}%
                  </Badge>
                )}
              </div>

              {predictionResult.aiMessage && (
                <p className="text-muted-foreground text-sm leading-relaxed">{predictionResult.aiMessage}</p>
              )}

              {predictionResult.catatan && (
                <p className="text-foreground/90 text-sm leading-relaxed">{predictionResult.catatan}</p>
              )}

              {probabilityEntries.length > 0 && (
                <ul className="flex flex-col gap-3" aria-label="Peluang tiap tingkat">
                  {probabilityEntries.map(([levelName, probabilityValue]) => (
                    <ProbabilityRow
                      key={levelName}
                      label={levelName}
                      percentage={formatProbabilityPercentage(probabilityValue)}
                    />
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-muted-foreground font-mono text-xs">
                  Track: {predictionResult.track.toUpperCase()} • Kategori: {predictionResult.kategori || '-'} • Model:{' '}
                  {predictionResult.model || 'tidak diketahui'}
                </p>
                {onUse && predictionResult.modelSuggestedLevel && (
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-lg"
                    onClick={() => onUse(predictionResult.modelSuggestedLevel)}
                  >
                    Gunakan level ini
                  </Button>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {predictionResult.modelSuggestedLevel && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      onClick={() => {
                        setFinalLaoshiLevel(predictionResult.modelSuggestedLevel);
                        onUse?.(predictionResult.modelSuggestedLevel);
                      }}
                    >
                      Gunakan level ini
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {predictionMode !== null && (
            <div className="bg-muted/20 space-y-4 border p-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Keputusan Akhir Laoshi &amp; Simpan Penilaian</p>
                <p className="text-muted-foreground text-xs">
                  Opsional jika hanya simulasi. Untuk menyimpan ke database, pastikan siswa sudah dipilih di atas.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="final-laoshi-level">Level Akhir (Laoshi)</FieldLabel>
                  <Input
                    id="final-laoshi-level"
                    value={finalLaoshiLevel}
                    onChange={(event) => setFinalLaoshiLevel(event.target.value)}
                    placeholder="Contoh: Shuo 3 atau HSK 2"
                    className="rounded-none"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="laoshi-notes">Catatan Laoshi (opsional)</FieldLabel>
                  <Textarea
                    id="laoshi-notes"
                    rows={1}
                    value={laoshiNotes}
                    onChange={(event) => setLaoshiNotes(event.target.value)}
                    placeholder="Catatan evaluasi pelafalan, kelancaran, dll."
                    className="min-h-9 rounded-none"
                  />
                </Field>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  className="rounded-none"
                  disabled={!selectedStudentId || createAssessment.isPending}
                  onClick={() => void handleSaveAssessment()}
                >
                  {createAssessment.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {createAssessment.isPending ? 'Menyimpan...' : 'Simpan Penilaian'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AnalysisOverlay phase={phase} slow={slow} modeTitle={modeMeta?.title ?? ''} />
    </>
  );
}
