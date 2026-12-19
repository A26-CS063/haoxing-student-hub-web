import type { DashboardAnalyticsPayload } from '@/types/analytics.types';

/**
 * Dummy analytics dataset used to preview visualizations before backend endpoints are implemented.
 * Mirrors the contract documented in docs/analytics-api-contract.md.
 */
export const DASHBOARD_ANALYTICS_DUMMY: DashboardAnalyticsPayload = {
  period: '6m',
  generatedAt: '2026-12-19T00:00:00.000Z',
  studentTrends: [
    { month: '2026-07', label: 'Jul', activeStudents: 84, newEnrollments: 18, graduatedStudents: 6 },
    { month: '2026-08', label: 'Agu', activeStudents: 92, newEnrollments: 22, graduatedStudents: 8 },
    { month: '2026-09', label: 'Sep', activeStudents: 101, newEnrollments: 24, graduatedStudents: 9 },
    { month: '2026-10', label: 'Okt', activeStudents: 112, newEnrollments: 27, graduatedStudents: 11 },
    { month: '2026-11', label: 'Nov', activeStudents: 124, newEnrollments: 31, graduatedStudents: 12 },
    { month: '2026-12', label: 'Des', activeStudents: 136, newEnrollments: 34, graduatedStudents: 14 },
  ],
  studentStatuses: [
    { key: 'aktif', label: 'Aktif', count: 136, tone: 'success' },
    { key: 'terdaftar', label: 'Terdaftar', count: 28, tone: 'primary' },
    { key: 'calon', label: 'Calon Siswa', count: 19, tone: 'warning' },
    { key: 'selesai', label: 'Lulus / Selesai', count: 42, tone: 'neutral' },
    { key: 'batal', label: 'Batal', count: 9, tone: 'danger' },
  ],
  classOccupancy: [
    {
      classId: 'cls-01',
      className: 'HSK 1 - Pagi A',
      programName: 'HSK 1 Reguler',
      teacherName: 'Mei Laoshi',
      enrolledCount: 14,
      capacity: 15,
      occupancyRate: 93,
    },
    {
      classId: 'cls-02',
      className: 'HSK 2 - Malam B',
      programName: 'HSK 2 Intensif',
      teacherName: 'Wei Laoshi',
      enrolledCount: 12,
      capacity: 12,
      occupancyRate: 100,
    },
    {
      classId: 'cls-03',
      className: 'HSK 3 - Weekend',
      programName: 'HSK 3 Reguler',
      teacherName: 'Lin Laoshi',
      enrolledCount: 9,
      capacity: 12,
      occupancyRate: 75,
    },
    {
      classId: 'cls-04',
      className: 'Mandarin Kids A',
      programName: 'Kids Basic',
      teacherName: 'Mei Laoshi',
      enrolledCount: 11,
      capacity: 14,
      occupancyRate: 79,
    },
    {
      classId: 'cls-05',
      className: 'Business Conversation',
      programName: 'Mandarin Bisnis',
      teacherName: 'Chen Laoshi',
      enrolledCount: 7,
      capacity: 10,
      occupancyRate: 70,
    },
  ],
  teacherWorkloads: [
    { teacherId: 'tch-01', teacherName: 'Mei Laoshi', classCount: 4, totalStudents: 48 },
    { teacherId: 'tch-02', teacherName: 'Wei Laoshi', classCount: 3, totalStudents: 35 },
    { teacherId: 'tch-03', teacherName: 'Lin Laoshi', classCount: 3, totalStudents: 31 },
    { teacherId: 'tch-04', teacherName: 'Chen Laoshi', classCount: 2, totalStudents: 22 },
  ],
  assessmentSummary: {
    totalAssessments: 148,
    validatedByLaoshi: 126,
    pendingValidation: 22,
    averageScore: 84.6,
    aiAgreementRate: 91,
  },
  assessmentScoreBuckets: [
    { rangeLabel: '< 60', count: 6 },
    { rangeLabel: '60-69', count: 14 },
    { rangeLabel: '70-79', count: 32 },
    { rangeLabel: '80-89', count: 58 },
    { rangeLabel: '90-100', count: 38 },
  ],
  reviewSummary: {
    totalReviews: 94,
    averageRating: 4.8,
    positifCount: 82,
    negatifCount: 4,
    unlabeledCount: 8,
  },
  ratingDistribution: [
    { rating: 5, label: '5 Bintang', count: 72 },
    { rating: 4, label: '4 Bintang', count: 14 },
    { rating: 3, label: '3 Bintang', count: 4 },
    { rating: 2, label: '2 Bintang', count: 2 },
    { rating: 1, label: '1 Bintang', count: 2 },
  ],
  financeCashflow: [
    { month: '2026-07', label: 'Jul', incomeIdr: 42500000, expenseIdr: 21000000, netIdr: 21500000 },
    { month: '2026-08', label: 'Agu', incomeIdr: 48200000, expenseIdr: 23400000, netIdr: 24800000 },
    { month: '2026-09', label: 'Sep', incomeIdr: 51800000, expenseIdr: 22900000, netIdr: 28900000 },
    { month: '2026-10', label: 'Okt', incomeIdr: 56400000, expenseIdr: 25100000, netIdr: 31300000 },
    { month: '2026-11', label: 'Nov', incomeIdr: 62900000, expenseIdr: 26800000, netIdr: 36100000 },
    { month: '2026-12', label: 'Des', incomeIdr: 68500000, expenseIdr: 28200000, netIdr: 40300000 },
  ],
  financePaymentMethods: [
    { key: 'transfer', label: 'Transfer Bank', amountIdr: 41200000, count: 48, tone: 'primary' },
    { key: 'qris', label: 'QRIS', amountIdr: 19800000, count: 31, tone: 'success' },
    { key: 'tunai', label: 'Tunai', amountIdr: 7500000, count: 12, tone: 'warning' },
  ],
  financePaymentKinds: [
    { key: 'pelunasan', label: 'Pelunasan', amountIdr: 51300000, count: 62, tone: 'success' },
    { key: 'dp', label: 'DP (Uang Muka)', amountIdr: 17200000, count: 29, tone: 'warning' },
  ],
  financeExpenseCategories: [
    { key: 'gaji_pengajar', label: 'Gaji Pengajar', amountIdr: 14500000, tone: 'primary' },
    { key: 'sewa_studio', label: 'Sewa Tempat / Kelas', amountIdr: 7200000, tone: 'warning' },
    { key: 'iklan', label: 'Iklan & Promosi', amountIdr: 3400000, tone: 'neutral' },
    { key: 'internet_listrik', label: 'Internet & Listrik', amountIdr: 1950000, tone: 'success' },
    { key: 'operasional_lain', label: 'Operasional Lainnya', amountIdr: 1150000, tone: 'danger' },
  ],
  financeRefundSummary: {
    totalRequests: 16,
    eligibleCount: 11,
    ineligibleCount: 5,
    totalRefundAmountIdr: 9850000,
  },
  financeRefundTrends: [
    { month: '2026-07', label: 'Jul', eligibleCount: 1, ineligibleCount: 1, totalRequests: 2 },
    { month: '2026-08', label: 'Agu', eligibleCount: 2, ineligibleCount: 0, totalRequests: 2 },
    { month: '2026-09', label: 'Sep', eligibleCount: 1, ineligibleCount: 2, totalRequests: 3 },
    { month: '2026-10', label: 'Okt', eligibleCount: 3, ineligibleCount: 1, totalRequests: 4 },
    { month: '2026-11', label: 'Nov', eligibleCount: 2, ineligibleCount: 0, totalRequests: 2 },
    { month: '2026-12', label: 'Des', eligibleCount: 2, ineligibleCount: 1, totalRequests: 3 },
  ],
};

export function formatCompactRupiah(amountIdr: number): string {
  if (amountIdr >= 1_000_000) {
    const millions = amountIdr / 1_000_000;
    return `Rp ${millions.toFixed(millions % 1 === 0 ? 0 : 1)} jt`;
  }
  if (amountIdr >= 1_000) {
    return `Rp ${Math.round(amountIdr / 1_000)} rb`;
  }
  return `Rp ${amountIdr}`;
}
