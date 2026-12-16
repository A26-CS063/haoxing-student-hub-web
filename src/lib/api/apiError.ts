export interface ApiConflictDetail {
  conflictingClassId?: string;
  conflictType?: string;
  message: string;
  conflictingProgramName?: string;
  conflictingTime?: string;
}

export class ApiClientError extends Error {
  status?: number;
  errors?: Record<string, string[]> | string[];
  conflicts?: ApiConflictDetail[];

  constructor(
    message: string,
    options?: {
      status?: number;
      errors?: Record<string, string[]> | string[];
      conflicts?: ApiConflictDetail[];
    },
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = options?.status;
    this.errors = options?.errors;
    this.conflicts = options?.conflicts;
  }
}

export function getErrorMessage(err: unknown, fallback = 'Terjadi kesalahan pada server.'): string {
  if (err instanceof ApiClientError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
