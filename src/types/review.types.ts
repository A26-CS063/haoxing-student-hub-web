export type ReviewSentimentType = 'positif' | 'negatif';

export interface ReviewResponse {
  reviewId: string;
  studentId: string;
  studentName: string | null;
  reviewDate: string;
  rating: number;
  reviewText: string;
  sentimentLabel: ReviewSentimentType | null;
  labelSource: string | null;
}

export interface ReviewSummary {
  totalReviews: number;
  averageRating: number;
  positifCount: number;
  negatifCount: number;
  unlabeledCount: number;
}

export interface ReviewPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ReviewListResponse {
  reviews: ReviewResponse[];
  summary: ReviewSummary;
  pagination: ReviewPagination;
}

export interface ReviewQueryParams {
  search?: string;
  studentId?: string;
  rating?: number;
  sentimentLabel?: '' | ReviewSentimentType;
  page?: number;
  limit?: number;
}

export interface CreateReviewPayload {
  studentId: string;
  reviewDate?: string;
  rating: number;
  reviewText: string;
  sentimentLabel?: ReviewSentimentType | null;
  labelSource?: string | null;
}

export interface UpdateReviewPayload {
  reviewDate?: string;
  rating?: number;
  reviewText?: string;
  sentimentLabel?: ReviewSentimentType | null;
  labelSource?: string | null;
}

export interface ReviewApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}
