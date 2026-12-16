export const queryKeys = {
  students: {
    all: ['students'] as const,
    list: (params?: object) => ['students', 'list', params ?? {}] as const,
    detail: (id: string) => ['students', 'detail', id] as const,
  },
  classes: {
    all: ['classes'] as const,
    list: (params?: object) => ['classes', 'list', params ?? {}] as const,
    detail: (id: string) => ['classes', 'detail', id] as const,
  },
  enrollments: {
    all: ['enrollments'] as const,
    list: (params?: object) => ['enrollments', 'list', params ?? {}] as const,
    conflict: (studentId: string, classId: string) => ['enrollments', 'conflict', studentId, classId] as const,
  },
  programs: {
    all: ['programs'] as const,
    list: (params?: object) => ['programs', 'list', params ?? {}] as const,
    teachers: ['programs', 'teachers'] as const,
    periods: ['programs', 'periods'] as const,
  },
  assessments: {
    all: ['assessments'] as const,
    list: (params?: object) => ['assessments', 'list', params ?? {}] as const,
  },
  finance: {
    all: ['finance'] as const,
    summary: (params?: object) => ['finance', 'summary', params ?? {}] as const,
    ledger: (params?: object) => ['finance', 'ledger', params ?? {}] as const,
    payments: (params?: object) => ['finance', 'payments', params ?? {}] as const,
    paymentDetail: (id: string) => ['finance', 'payments', 'detail', id] as const,
    refunds: (params?: object) => ['finance', 'refunds', params ?? {}] as const,
  },
  reviews: {
    all: ['reviews'] as const,
    list: (params?: object) => ['reviews', 'list', params ?? {}] as const,
  },
  faq: {
    all: ['faq'] as const,
    history: (params?: object) => ['faq', 'history', params ?? {}] as const,
  },
  cms: {
    content: ['cms', 'content'] as const,
  },
};
