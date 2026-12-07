import { useState } from "react";
import {
  Check,
  Loader2,
  PencilLine,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface RubricCriterionDraft {
  id: string;
  label: string;
  maxPoints: number;
  suggestedPoints: number;
  rationale: string;
}

export interface RubricSuggestionResult {
  sourceMode: "ai" | "fallback";
  summaryNote: string;
  items: RubricCriterionDraft[];
}

interface RubricSuggestionPanelProps {
  /** Konteks tugas/penilaian yang sedang dinilai Laoshi */
  assessmentContext: string;
  /** Daftar kriteria aktif di form rubrik Laoshi saat ini */
  criteria: Array<{
    id: string;
    label: string;
    maxPoints: number;
    currentPoints?: number;
  }>;
  /** Dipanggil saat Laoshi memilih untuk menerapkan saran poin ke form */
  onApplySuggestion: (
    appliedPointsById: Record<string, number>,
    summaryNote: string,
  ) => void;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "https://haoxing-core-api.vercel.app"
)
  .trim()
  .replace(/\/+$/, "");

function getAccessToken(): string | null {
  try {
    const raw = localStorage.getItem("hsh.session");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken ?? null;
  } catch {
    return null;
  }
}

function clampPoints(value: number, maxPoints: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(maxPoints, Math.round(value * 10) / 10));
}

function buildLocalFallbackSuggestion(
  criteria: RubricSuggestionPanelProps["criteria"],
  assessmentContext: string,
): RubricSuggestionResult {
  const items: RubricCriterionDraft[] = criteria.map((c) => {
    const baseline =
      typeof c.currentPoints === "number" && c.currentPoints > 0
        ? c.currentPoints
        : Math.round(c.maxPoints * 0.8);
    return {
      id: c.id,
      label: c.label,
      maxPoints: c.maxPoints,
      suggestedPoints: clampPoints(baseline, c.maxPoints),
      rationale: `Estimasi awal (${Math.round((clampPoints(baseline, c.maxPoints) / Math.max(1, c.maxPoints)) * 100)}%) berdasarkan bobot kriteria "${c.label}". Sesuaikan dengan hasil aktual siswa.`,
    };
  });

  return {
    sourceMode: "fallback",
    summaryNote: assessmentContext.trim()
      ? `Saran awal untuk konteks "${assessmentContext.trim()}". Keputusan akhir tetap pada Laoshi.`
      : "Saran awal rubrik poin. Keputusan akhir tetap pada Laoshi.",
    items,
  };
}

async function requestAiRubricSuggestion(
  assessmentContext: string,
  criteria: RubricSuggestionPanelProps["criteria"],
): Promise<RubricSuggestionResult> {
  const token = getAccessToken();
  const prompt = [
    "Bantu berikan saran poin rubrik penilaian bahasa Mandarin (hanya sebagai draf saran untuk Laoshi).",
    assessmentContext.trim() ? `Konteks: ${assessmentContext.trim()}` : "",
    "Kriteria:",
    ...criteria.map((c) => `- ${c.label} (maks ${c.maxPoints} poin)`),
    "Jawab ringkas dan objektif.",
  ]
    .filter(Boolean)
    .join("\n");

  const response = await fetch(`${API_BASE_URL}/api/v1/faq`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ pertanyaan: prompt.slice(0, 500) }),
  });

  if (!response.ok) {
    throw new Error("Endpoint AI tidak merespons");
  }

  const raw = (await response.json()) as {
    data?: { jawaban?: string; answer?: string };
    jawaban?: string;
    answer?: string;
  };
  const aiText = (
    raw?.data?.jawaban ??
    raw?.data?.answer ??
    raw?.jawaban ??
    raw?.answer ??
    ""
  ).trim();

  const base = buildLocalFallbackSuggestion(criteria, assessmentContext);
  if (!aiText) {
    return base;
  }

  return {
    sourceMode: "ai",
    summaryNote: aiText.slice(0, 320),
    items: base.items,
  };
}

export function RubricSuggestionPanel({
  assessmentContext,
  criteria,
  onApplySuggestion,
}: RubricSuggestionPanelProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<RubricSuggestionResult | null>(
    null,
  );
  const [draftPoints, setDraftPoints] = useState<Record<string, number>>({});
  const [appliedNotice, setAppliedNotice] = useState(false);

  async function handleGenerateSuggestion() {
    if (criteria.length === 0 || loading) return;
    setLoading(true);
    setErrorMsg(null);
    setAppliedNotice(false);

    try {
      const result = await requestAiRubricSuggestion(
        assessmentContext,
        criteria,
      );
      setSuggestion(result);
      const nextDrafts: Record<string, number> = {};
      for (const item of result.items) {
        nextDrafts[item.id] = item.suggestedPoints;
      }
      setDraftPoints(nextDrafts);
    } catch {
      const fallback = buildLocalFallbackSuggestion(
        criteria,
        assessmentContext,
      );
      setSuggestion(fallback);
      const nextDrafts: Record<string, number> = {};
      for (const item of fallback.items) {
        nextDrafts[item.id] = item.suggestedPoints;
      }
      setDraftPoints(nextDrafts);
      setErrorMsg(
        "Layanan AI sedang tidak terjangkau; ditampilkan saran draf lokal agar Laoshi tetap bisa menilai.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handlePointChange(id: string, maxPoints: number, rawValue: string) {
    const parsed = Number(rawValue);
    setDraftPoints((prev) => ({
      ...prev,
      [id]: clampPoints(parsed, maxPoints),
    }));
    setAppliedNotice(false);
  }

  function handleApply() {
    if (!suggestion) return;
    onApplySuggestion(draftPoints, suggestion.summaryNote);
    setAppliedNotice(true);
  }

  function handleDismiss() {
    setSuggestion(null);
    setDraftPoints({});
    setErrorMsg(null);
    setAppliedNotice(false);
  }

  return (
    <Card className="border-dashed">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Asisten Saran Rubrik Poin</CardTitle>
            <Badge variant="outline">Saran AI • Keputusan Laoshi</Badge>
          </div>
          <CardDescription>
            AI hanya membantu menyusun usulan poin awal. Nilai akhir sepenuhnya ditentukan oleh Laoshi.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || criteria.length === 0}
          onClick={() => void handleGenerateSuggestion()}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          {loading ? "Menyusun saran..." : "Minta Saran AI"}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {errorMsg && (
          <Alert>
            <TriangleAlert className="size-4" />
            <AlertTitle>Mode Draf Lokal</AlertTitle>
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        {!suggestion && !loading && (
          <p className="text-xs text-muted-foreground">
            Klik <span className="font-semibold text-foreground">Minta Saran AI</span> untuk membuat draf poin per kriteria yang dapat Anda edit sebelum diterapkan ke form.
          </p>
        )}

        {suggestion && (
          <div className="space-y-4">
            <div className="rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
              <div className="mb-1 flex items-center gap-2 font-semibold text-foreground">
                <span>Catatan Saran</span>
                <Badge variant="secondary">
                  {suggestion.sourceMode === "ai" ? "Asisten AI" : "Draf Awal"}
                </Badge>
              </div>
              <p>{suggestion.summaryNote}</p>
            </div>

            <div className="space-y-2.5">
              {suggestion.items.map((item) => {
                const currentDraft =
                  draftPoints[item.id] ?? item.suggestedPoints;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <PencilLine className="size-3.5 text-muted-foreground" />
                        <span>{item.label}</span>
                        <span className="text-xs font-normal text-muted-foreground">
                          (Maks: {item.maxPoints})
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.rationale}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <label
                        htmlFor={`draft-pts-${item.id}`}
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Poin:
                      </label>
                      <input
                        id={`draft-pts-${item.id}`}
                        type="number"
                        min={0}
                        max={item.maxPoints}
                        step={0.5}
                        value={currentDraft}
                        onChange={(e) =>
                          handlePointChange(
                            item.id,
                            item.maxPoints,
                            e.target.value,
                          )
                        }
                        className="w-20 rounded-lg border bg-background px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {appliedNotice && (
              <p className="text-xs font-medium text-emerald-700">
                Saran poin telah disalin ke form rubrik. Silakan periksa dan simpan keputusan akhir Anda.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDismiss}
              >
                <X className="size-4" />
                Abaikan Saran
              </Button>
              <Button type="button" size="sm" onClick={handleApply}>
                <Check className="size-4" />
                Terapkan ke Form Laoshi
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}