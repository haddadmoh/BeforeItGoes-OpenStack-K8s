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
import { environment } from '../../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly base = `${environment.apiBaseUrl}/api`;

  constructor(private http: HttpClient) {}

  createReview(dto: ReviewRequestDTO): Observable<ReviewResponseDTO> {
    return this.http.post<ReviewResponseDTO>(`${this.base}/reviews`, dto);
  }

  updateReview(reviewId: number, dto: ReviewUpdateDTO): Observable<ReviewResponseDTO> {
    return this.http.put<ReviewResponseDTO>(`${this.base}/reviews/${reviewId}`, dto);
  }

  deleteReview(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/reviews/${reviewId}`);
  }

  getReviewsByOffer(offerId: number): Observable<ReviewResponseDTO[]> {
    return this.http.get<ReviewResponseDTO[]>(`${this.base}/offers/${offerId}/reviews`);
  }

  getRatingSummary(offerId: number): Observable<RatingSummaryDTO> {
    return this.http.get<RatingSummaryDTO>(`${this.base}/offers/${offerId}/rating`);
  }

  hasUserReviewed(offerId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.base}/offers/${offerId}/reviews/me`);
  }

  getUserReviewForOffer(offerId: number): Observable<ReviewResponseDTO> {
    return this.http.get<ReviewResponseDTO>(`${this.base}/offers/${offerId}/reviews/my-review`);
  }

  reactToReview(reviewId: number, dto: ReactionRequestDTO): Observable<ReactionCountsDTO> {
    return this.http.post<ReactionCountsDTO>(`${this.base}/reviews/${reviewId}/react`, dto);
  }

  removeReaction(reviewId: number): Observable<ReactionCountsDTO> {
    return this.http.delete<ReactionCountsDTO>(`${this.base}/reviews/${reviewId}/react`);
  }

  getReactions(reviewId: number): Observable<ReactionCountsDTO> {
    return this.http.get<ReactionCountsDTO>(`${this.base}/reviews/${reviewId}/reactions`);
  }

  reportReview(reviewId: number, dto: ReportRequestDTO): Observable<ReportResponseDTO> {
    return this.http.post<ReportResponseDTO>(`${this.base}/reviews/${reviewId}/report`, dto);
  }

  hasUserReported(reviewId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.base}/reviews/${reviewId}/report/me`);
  }
}
