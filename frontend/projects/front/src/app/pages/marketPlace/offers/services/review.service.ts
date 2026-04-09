import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ReviewRequestDTO,
  ReviewUpdateDTO,
  ReviewResponseDTO,
  RatingSummaryDTO,
} from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {

  private readonly base = 'http://localhost:8089/backend/api';

  constructor(private http: HttpClient) {}

  // ── POST /api/reviews ────────────────────────────────
  createReview(dto: ReviewRequestDTO): Observable<ReviewResponseDTO> {
    return this.http.post<ReviewResponseDTO>(`${this.base}/reviews`, dto);
  }

  // ── PUT /api/reviews/{reviewId} — modifier une review ─
  updateReview(reviewId: number, dto: ReviewUpdateDTO): Observable<ReviewResponseDTO> {
    return this.http.put<ReviewResponseDTO>(`${this.base}/reviews/${reviewId}`, dto);
  }

  // ── GET /api/offers/{offerId}/reviews ────────────────
  getReviewsByOffer(offerId: number): Observable<ReviewResponseDTO[]> {
    return this.http.get<ReviewResponseDTO[]>(
      `${this.base}/offers/${offerId}/reviews`
    );
  }

  // ── GET /api/offers/{offerId}/rating ─────────────────
  getRatingSummary(offerId: number): Observable<RatingSummaryDTO> {
    return this.http.get<RatingSummaryDTO>(
      `${this.base}/offers/${offerId}/rating`
    );
  }

  // ── GET /api/offers/{offerId}/reviews/me ─────────────
  hasUserReviewed(offerId: number): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.base}/offers/${offerId}/reviews/me`
    );
  }

  // ── GET /api/offers/{offerId}/reviews/my-review ──────
  // ✅ Récupérer la review de l'user pour pré-remplir le form d'édition
  getUserReviewForOffer(offerId: number): Observable<ReviewResponseDTO> {
    return this.http.get<ReviewResponseDTO>(
      `${this.base}/offers/${offerId}/reviews/my-review`
    );
  }
}