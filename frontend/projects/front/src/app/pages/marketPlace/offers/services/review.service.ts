import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ReviewRequestDTO,
  ReviewUpdateDTO,
  ReactionRequestDTO,
  ReviewResponseDTO,
  RatingSummaryDTO,
  ReactionCountsDTO,
  ReportRequestDTO,
  ReportResponseDTO,
} from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly base = 'http://localhost:8089/backend/api';

  constructor(private http: HttpClient) {}

  // ── POST /api/reviews ────────────────────────────────
  createReview(dto: ReviewRequestDTO): Observable<ReviewResponseDTO> {
    return this.http.post<ReviewResponseDTO>(`${this.base}/reviews`, dto);
  }

  // ── PUT /api/reviews/{reviewId} ──────────────────────
  updateReview(reviewId: number, dto: ReviewUpdateDTO): Observable<ReviewResponseDTO> {
    return this.http.put<ReviewResponseDTO>(`${this.base}/reviews/${reviewId}`, dto);
  }

  // ── ✅ DELETE /api/reviews/{reviewId} ────────────────
  deleteReview(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/reviews/${reviewId}`);
  }

  // ── GET /api/offers/{offerId}/reviews ────────────────
  getReviewsByOffer(offerId: number): Observable<ReviewResponseDTO[]> {
    return this.http.get<ReviewResponseDTO[]>(`${this.base}/offers/${offerId}/reviews`);
  }

  // ── GET /api/offers/{offerId}/rating ─────────────────
  getRatingSummary(offerId: number): Observable<RatingSummaryDTO> {
    return this.http.get<RatingSummaryDTO>(`${this.base}/offers/${offerId}/rating`);
  }

  // ── GET /api/offers/{offerId}/reviews/me ─────────────
  hasUserReviewed(offerId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.base}/offers/${offerId}/reviews/me`);
  }

  // ── GET /api/offers/{offerId}/reviews/my-review ──────
  getUserReviewForOffer(offerId: number): Observable<ReviewResponseDTO> {
    return this.http.get<ReviewResponseDTO>(`${this.base}/offers/${offerId}/reviews/my-review`);
  }

  // ── ✅ POST /api/reviews/{reviewId}/react ─────────────
  reactToReview(reviewId: number, dto: ReactionRequestDTO): Observable<ReactionCountsDTO> {
    return this.http.post<ReactionCountsDTO>(`${this.base}/reviews/${reviewId}/react`, dto);
  }

  // ── ✅ DELETE /api/reviews/{reviewId}/react ───────────
  removeReaction(reviewId: number): Observable<ReactionCountsDTO> {
    return this.http.delete<ReactionCountsDTO>(`${this.base}/reviews/${reviewId}/react`);
  }

  // ── ✅ GET /api/reviews/{reviewId}/reactions ──────────
  getReactions(reviewId: number): Observable<ReactionCountsDTO> {
    return this.http.get<ReactionCountsDTO>(`${this.base}/reviews/${reviewId}/reactions`);
  }

  // ── ✅ POST /api/reviews/{reviewId}/report ─────────────
  reportReview(reviewId: number, dto: ReportRequestDTO): Observable<ReportResponseDTO> {
    return this.http.post<ReportResponseDTO>(`${this.base}/reviews/${reviewId}/report`, dto);
  }

  // ── ✅ GET /api/reviews/{reviewId}/report/me ──────────
  hasUserReported(reviewId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.base}/reviews/${reviewId}/report/me`);
  }
}
