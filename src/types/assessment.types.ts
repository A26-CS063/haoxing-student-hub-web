export type AssessmentTypeValue = 'pretest_wawancara' | 'nilai_akhir_kelas';
export type AssessmentTrack = 'shuo' | 'hsk';
export type AiEvaluationStatus = 'live' | 'fallback' | 'skipped';

export interface RubricScoresPayload {
  pronunciationScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabScore: number;
  toneScore: number;
  communicationScore: number;
}

export interface AssessmentResponse extends RubricScoresPayload {
  assessmentId: string;
  studentId: string;
  studentName: string | null;
  studentCode: string | null;
  registrationId: string | null;
  assessmentType: AssessmentTypeValue;
  requestedLevel: string;
  evaluatorId: string | null;
  evaluatorName: string | null;
  assessmentDate: string;
  totalScore: number;
  modelSuggestedLevel: string | null;
  confidenceScore: number | null;
  finalLaoshiLevel: string | null;
  laoshiNotes: string | null;
  isValidated: boolean;
}

export interface AssessmentSummary {
  total: number;
  validatedCount: number;
  pendingValidationCount: number;
}

export interface AssessmentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AssessmentListResponse {
  assessments: AssessmentResponse[];
  summary: AssessmentSummary;
  pagination: AssessmentPagination;
}

export interface AiPredictionResult {
  track: AssessmentTrack;
  modelSuggestedLevel: string;
  confidenceScore: number | null;
  totalScore: number;
  probabilitas: Record<string, number>;
  kategori: string;
  catatan: string;
  model: string;
  aiStatus: AiEvaluationStatus;
  aiMessage: string;
}

export interface SaveAssessmentResult {
  assessment: AssessmentResponse;
  aiEvaluation: AiPredictionResult;
}

export interface AssessmentQueryParams {
  search?: string;
  studentId?: string;
  registrationId?: string;
  assessmentType?: AssessmentTypeValue | '';
  evaluatorId?: string;
  isValidated?: 'true' | 'false' | '';
  page?: number;
  limit?: number;
}

export interface PredictShuoPayload extends RubricScoresPayload {
  requestedLevel: string | number;
}

export interface RubricIndonesianScoresPayload {
  pelafalan: number;
  kelancaran: number;
  tata_bahasa: number;
  kosakata: number;
  nada: number;
  komunikasi: number;
}

export interface PredictLevelPayload extends RubricIndonesianScoresPayload {
  level_diminta: number;
}

export interface NewStudentOnboardingPayload {
  fullName: string;
  phone: string;
  city?: string | null;
  age?: number | null;
  highestHskCert?: string | null;
  notes?: string | null;
}

export interface CreateAssessmentPayload extends RubricScoresPayload {
  studentId?: string;
  newStudent?: NewStudentOnboardingPayload;
  registrationId?: string;
  assessmentType?: AssessmentTypeValue;
  track?: AssessmentTrack;
  requestedLevel?: string | number;
  evaluatorId?: string;
  assessmentDate?: string;
  totalScore?: number;
  modelSuggestedLevel?: string | null;
  confidenceScore?: number | null;
  finalLaoshiLevel?: string | null;
  laoshiNotes?: string | null;
  isValidated?: boolean;
  skipAi?: boolean;
}

export interface UpdateAssessmentPayload extends Partial<RubricScoresPayload> {
  track?: AssessmentTrack;
  requestedLevel?: string | number;
  evaluatorId?: string | null;
  assessmentDate?: string;
  totalScore?: number;
  modelSuggestedLevel?: string | null;
  confidenceScore?: number | null;
  finalLaoshiLevel?: string | null;
  laoshiNotes?: string | null;
  isValidated?: boolean;
  reEvaluateAi?: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}
