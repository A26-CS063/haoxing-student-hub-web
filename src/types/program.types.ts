export interface ProgramResponse {
  programId: string;
  programName: string;
  programType: string;
  levelCode: string;
  availableModes: string;
  priceIdr: string;
  defaultQuota: number;
  sessionCount: number;
  requiresPretest: boolean;
  requiredHskCert: string | null;
  packageComponents: string | null;
  isActive: boolean;
}

export interface ProgramQueryParams {
  search?: string;
  programType?: string;
  isActive?: '' | 'true' | 'false';
  requiresPretest?: '' | 'true' | 'false';
}

export interface CreateProgramPayload {
  programName: string;
  programType: string;
  levelCode: string;
  availableModes: string;
  priceIdr: number;
  defaultQuota?: number;
  sessionCount?: number;
  requiresPretest?: boolean;
  requiredHskCert?: string | null;
  packageComponents?: string | null;
  isActive?: boolean;
}

export interface UpdateProgramPayload {
  programName?: string;
  programType?: string;
  levelCode?: string;
  availableModes?: string;
  priceIdr?: number;
  defaultQuota?: number;
  sessionCount?: number;
  requiresPretest?: boolean;
  requiredHskCert?: string | null;
  packageComponents?: string | null;
  isActive?: boolean;
}

export interface TeacherResponse {
  teacherId: string;
  name: string;
  specialization: string;
}

export interface CreateTeacherPayload {
  name: string;
  specialization: string;
}

export interface UpdateTeacherPayload {
  name?: string;
  specialization?: string;
}

export interface PeriodResponse {
  periodId: string;
  month: string;
  startDate: string;
  endDate: string;
  dpDeadline: string;
}

export interface CreatePeriodPayload {
  periodId?: string;
  month: string;
  startDate: string;
  endDate: string;
  dpDeadline: string;
}

export interface UpdatePeriodPayload {
  month?: string;
  startDate?: string;
  endDate?: string;
  dpDeadline?: string;
}

export interface ProgramApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}
