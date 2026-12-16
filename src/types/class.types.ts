export type ClassScheduleConflictType = 'teacher_schedule' | 'room_schedule';

export interface ClassScheduleConflictDetail {
  conflictType: ClassScheduleConflictType;
  conflictingClassId: string;
  conflictingProgramName: string;
  conflictingTime: string;
  message: string;
}

export interface ClassProgramInfo {
  programId: string;
  programName: string;
  programType: string;
  levelCode: string;
  priceIdr: string;
  availableModes: string;
  requiresPretest: boolean;
}

export interface ClassTeacherInfo {
  teacherId: string;
  name: string;
  specialization: string;
}

export interface ClassPeriodInfo {
  periodId: string;
  month: string;
  startDate: string;
  endDate: string;
}

export interface ClassEnrolledStudentItem {
  enrollmentId: string;
  studentId: string;
  studentCode: string | null;
  fullName: string;
  status: string;
  enrolledAt: string;
}

export interface ClassScheduleSummary {
  classId: string;
  periodId: string;
  programId: string;
  groupName: string;
  teacherId: string;
  room: string;
  startTime: string;
  endTime: string;
  quotaMax: number;
  enrolledCount: number;
  remainingQuota: number;
  isFull: boolean;
  program: ClassProgramInfo;
  teacher: ClassTeacherInfo;
  period: ClassPeriodInfo;
}

export interface ClassScheduleDetail extends ClassScheduleSummary {
  enrollments: ClassEnrolledStudentItem[];
}

export interface ClassPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ClassListResponse {
  classes: ClassScheduleSummary[];
  pagination: ClassPaginationMeta;
}

export interface ClassQueryParams {
  periodId?: string;
  programId?: string;
  teacherId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateClassPayload {
  periodId: string;
  programId: string;
  groupName: string;
  teacherId: string;
  room: string;
  startTime: string;
  endTime: string;
  quotaMax?: number;
}

export interface UpdateClassPayload {
  groupName?: string;
  teacherId?: string;
  room?: string;
  startTime?: string;
  endTime?: string;
  quotaMax?: number;
}

export interface ClassApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
  conflicts?: ClassScheduleConflictDetail[];
}
