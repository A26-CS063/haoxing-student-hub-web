export type AnalyticsPeriodOption = '3m' | '6m' | '12m';

export interface MonthlyStudentTrendPoint {
  month: string;
  label: string;
  activeStudents: number;
  newEnrollments: number;
  graduatedStudents: number;
}

export interface StatusDistributionItem {
  key: string;
  label: string;
  count: number;
  tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}

export interface ClassOccupancyItem {
  classId: string;
  className: string;
  programName: string;
  teacherName: string;
  enrolledCount: number;
  capacity: number;
  occupancyRate: number;
}

export interface TeacherWorkloadItem {
  teacherId: string;
  teacherName: string;
  classCount: number;
  totalStudents: number;
}

export interface AssessmentScoreBucket {
  rangeLabel: string;
  count: number;
}

export interface AssessmentValidationSummary {
  totalAssessments: number;
  validatedByLaoshi: number;
  pendingValidation: number;
  averageScore: number;
  aiAgreementRate: number;
}

export interface MonthlyCashflowPoint {
  month: string;
  label: string;
  incomeIdr: number;
  expenseIdr: number;
  netIdr: number;
}

export interface BreakdownAmountItem {
  key: string;
  label: string;
  amountIdr: number;
  count?: number;
  tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}

export interface RatingDistributionItem {
  rating: number;
  label: string;
  count: number;
}

export interface RefundAnalyticsSummary {
  totalRequests: number;
  eligibleCount: number;
  ineligibleCount: number;
  totalRefundAmountIdr: number;
}

export interface MonthlyRefundTrendPoint {
  month: string;
  label: string;
  eligibleCount: number;
  ineligibleCount: number;
  totalRequests: number;
}

export interface ReviewSentimentSummary {
  totalReviews: number;
  averageRating: number;
  positifCount: number;
  negatifCount: number;
  unlabeledCount: number;
}

export interface DashboardAnalyticsPayload {
  period: AnalyticsPeriodOption;
  generatedAt: string;
  studentTrends: MonthlyStudentTrendPoint[];
  studentStatuses: StatusDistributionItem[];
  classOccupancy: ClassOccupancyItem[];
  teacherWorkloads: TeacherWorkloadItem[];
  assessmentSummary: AssessmentValidationSummary;
  assessmentScoreBuckets: AssessmentScoreBucket[];
  reviewSummary: ReviewSentimentSummary;
  ratingDistribution: RatingDistributionItem[];
  financeCashflow?: MonthlyCashflowPoint[];
  financePaymentMethods?: BreakdownAmountItem[];
  financePaymentKinds?: BreakdownAmountItem[];
  financeExpenseCategories?: BreakdownAmountItem[];
  financeRefundSummary?: RefundAnalyticsSummary;
  financeRefundTrends?: MonthlyRefundTrendPoint[];
}
