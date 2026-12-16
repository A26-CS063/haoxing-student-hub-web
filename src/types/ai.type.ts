export type FaqMode = 'generative' | 'fallback';

export interface FaqResult {
  answer: string;
  sources: string[];
  mode: FaqMode;
}

export interface LevelProbability {
  level: string;
  probability: number;
}

export interface LevelRecommendation {
  recommendedLevel: string;

  confidence: number;
  probabilities: LevelProbability[];
  model: string | null;
}

export interface PretestScores {
  skor_pretest: number;
  skor_listening: number;
  skor_grammar: number;
}

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}
