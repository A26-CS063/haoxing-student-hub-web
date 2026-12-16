import { ApiClientError } from '@/lib/api/apiError';
import { apiPost } from '@/lib/api/axiosClient';
import { ApiError, type FaqResult, type LevelRecommendation, type PretestScores } from '@/types/ai.type';
import type { FaqAskResult } from '@/types/faq.types';

const FAQ_TIMEOUT_MS = 45_000;

function mapApiError(err: unknown): ApiError {
  if (err instanceof ApiClientError) {
    const code =
      err.status === 429
        ? 'rate_limited'
        : err.status === 504
          ? 'timeout'
          : err.status && err.status >= 500
            ? 'server_error'
            : 'unknown';
    return new ApiError(err.status ?? 0, code, err.message);
  }
  return new ApiError(0, 'network', 'Tidak dapat terhubung ke server. Periksa koneksi, lalu coba lagi.');
}

export async function askFaq(_token: string, question: string): Promise<FaqResult> {
  try {
    const res = await apiPost<FaqAskResult>(
      '/faq',
      {
        pertanyaan: question.trim(),
      },
      {
        timeout: FAQ_TIMEOUT_MS,
      },
    );
    return {
      answer: res.jawaban,
      sources: res.sumber ?? [],
      mode: res.mode === 'fallback' ? 'fallback' : 'generative',
    };
  } catch (err) {
    throw mapApiError(err);
  }
}

export async function predictLevel(_token: string, scores: PretestScores): Promise<LevelRecommendation> {
  try {
    return await apiPost<LevelRecommendation>('/assessments/predict-level', scores, {
      timeout: FAQ_TIMEOUT_MS,
    });
  } catch (err) {
    throw mapApiError(err);
  }
}
