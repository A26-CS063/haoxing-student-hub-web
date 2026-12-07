export type EnrollmentLearningMode = 'online' | 'offline';

export type ScheduleConflictType =
  | 'quota_full'
  | 'duplicate_enrollment'
  | 'student_schedule';

export interface ScheduleConflictDetail {
  conflictType: ScheduleConflictType;
  conflictingClassId: string;
  conflictingProgramName: string;
  conflictingTime: string;
  message: string;
}

export interface EnrollmentCheckResult {
  eligible: boolean;
  studentId: string;
  classId: string;
  quotaMax: number;
  enrolledCount: number;
  remainingQuota: number;
  conflicts: ScheduleConflictDetail[];
  warnings: string[];
}

export interface EnrollmentClassScheduleInfo {
  classId: string;
  groupName: string;
  room: string | null;
  startTime: string;
  endTime: string;
  program: {
    programId?: string;
    programName: string;
    levelCode?: string | null;
  };
  teacher: {
    teacherId?: string;
    name: string;
  } | null;
  period: {
    periodId?: string;
    month: string;
  };
}

export interface EnrollmentStudentInfo {
  studentId: string;
  studentCode: string | null;
  fullName: string;
  status: string;
}

export interface EnrollmentRecord {
  enrollmentId: string;
  registrationId: string;
  itemId: string;
  studentId: string;
  classId: string;
  conflictChecked: boolean;
  quotaVerified: boolean;
  enrolledAt: string;
  student?: EnrollmentStudentInfo;
  classSchedule: EnrollmentClassScheduleInfo;
}

export interface EnrollmentResult {
  enrollmentId: string;
  registrationId: string;
  itemId: string;
  studentId: string;
  classId: string;
  conflictChecked: boolean;
  quotaVerified: boolean;
  enrolledAt: string;
  warnings: string[];
  classSchedule: EnrollmentClassScheduleInfo;
}

export interface EnrollmentPagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface EnrollmentListResponse {
  enrollments: EnrollmentRecord[];
  pagination: EnrollmentPagination;
}

export interface EnrollmentQueryParams {
  studentId?: string;
  classId?: string;
  periodId?: string;
  page?: number;
  limit?: number;
}

export interface CheckConflictParams {
  studentId: string;
  classId: string;
}

export interface CreateEnrollmentPayload {
  studentId: string;
  classId: string;
  learningMode?: EnrollmentLearningMode;
  needsDorm?: boolean;
  registrationId?: string;
  itemId?: string;
}

export interface EnrollmentApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}