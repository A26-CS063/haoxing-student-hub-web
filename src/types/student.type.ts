export const STUDENT_STATUSES = [
  "calon",
  "terdaftar",
  "aktif",
  "selesai",
  "batal",
] as const;

export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export const STUDENT_STATUS_LABEL: Record<StudentStatus, string> = {
  calon: "Calon",
  terdaftar: "Terdaftar",
  aktif: "Aktif",
  selesai: "Selesai",
  batal: "Batal",
};

export const STUDY_MODES = ["online", "offline", "paket"] as const;
export type StudyMode = (typeof STUDY_MODES)[number];

export const STUDY_MODE_LABEL: Record<StudyMode, string> = {
  online: "Online",
  offline: "Offline",
  paket: "Paket",
};

export interface StudentEnrollmentSummary {
  enrollmentId: string;
  registrationId?: string | null;
  studentId?: string;
  studentCode?: string | null;
  fullName?: string;
  classId: string;
  conflictChecked?: boolean;
  quotaVerified?: boolean;
  enrolledAt?: string;
  classSchedule?: {
    groupName?: string;
    room?: string | null;
    startTime?: string;
    endTime?: string;
    program?: {
      programId?: string;
      programName?: string;
      levelCode?: string | null;
    } | null;
    teacher?: {
      name?: string;
    } | null;
    period?: {
      month?: string;
    } | null;
  } | null;
}

export interface StudentAssessmentSummary {
  assessmentId: string;
  studentId?: string;
  studentCode?: string | null;
  fullName?: string;
  classId?: string | null;
  assessmentType?: string;
  requestedLevel?: string | null;
  assessmentDate?: string;
  pronunciationScore?: number | null;
  fluencyScore?: number | null;
  grammarScore?: number | null;
  vocabScore?: number | null;
  toneScore?: number | null;
  communicationScore?: number | null;
  totalScore?: number | null;
  modelSuggestedLevel?: string | null;
  confidenceScore?: number | null;
  finalLaoshiLevel?: string | null;
  laoshiNotes?: string | null;
  isValidated?: boolean;
}

export interface Student {
  /** Primary identifier di backend (contoh: HX-26101) */
  id: string;
  studentId: string;
  studentCode: string; // contoh: HX-2026-0001
  fullName: string;
  phone: string;
  city: string | null;
  age: number | null;
  highestHskCert: string | null;
  status: StudentStatus;
  hasPretest: boolean;
  recommendedHsk: string | null;
  isArchived: boolean;
  notes: string | null;
  registeredAt: string; // ISO string / YYYY-MM-DD
  updatedAt: string;
  archivedAt: string | null;

  /** Field turunan/kompatibilitas UI */
  program: string;
  mode: StudyMode;
  level: string | null;
  pretestScore: number | null;
  listeningScore: number | null;
  grammarScore: number | null;

  /** Detail opsional dari GET /students/:id */
  assessments?: StudentAssessmentSummary[];
  enrolledClasses?: StudentEnrollmentSummary[];
}

export interface StudentStatusSummary {
  total: number;
  calon: number;
  terdaftar: number;
  aktif: number;
  selesai: number;
  batal: number;
}

export type StudentSortField =
  | "studentCode"
  | "fullName"
  | "program"
  | "level"
  | "status"
  | "registeredAt";

export interface StudentQuery {
  page: number;
  pageSize: number;
  search?: string;
  sortField?: StudentSortField;
  sortDir?: "asc" | "desc";
  status?: StudentStatus | StudentStatus[];
  program?: string;
  mode?: StudyMode;
  level?: string;
  hasPretest?: boolean;
  registeredFrom?: string;
  registeredTo?: string;
  includeArchived?: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary?: StudentStatusSummary;
}

export interface StudentFilterOptions {
  programs: string[];
  levels: string[];
}

export interface CreateStudentPayload {
  fullName: string;
  phone: string;
  city?: string | null;
  age?: number | null;
  highestHskCert?: string | null;
  status?: StudentStatus;
  hasPretest?: boolean;
  recommendedHsk?: string | null;
  notes?: string | null;
}

export interface UpdateStudentPayload {
  fullName?: string;
  phone?: string;
  city?: string | null;
  age?: number | null;
  highestHskCert?: string | null;
  status?: StudentStatus;
  hasPretest?: boolean;
  recommendedHsk?: string | null;
  isArchived?: boolean;
  notes?: string | null;
}