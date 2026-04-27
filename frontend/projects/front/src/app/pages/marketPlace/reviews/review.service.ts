import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface OfferReviewRequest {
  reservationId: number;
  rating: number;
  comment?: string;
}

export interface OfferReviewResponse {
  id: number;
  offerId: number;
  offerTitle: string;
  reservationId: number;
  clientId: number;
  clientName: string;
  rating: number;
  comment?: string;
  createdAt: string;
  offerAverageRating?: number;
  offerReviewCount: number;
}

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly reviewsBase = `${environment.apiBaseUrl}/api/reviews`;
  private readonly offersBase  = `${environment.apiBaseUrl}/api/offers`;

  constructor(private http: HttpClient) {}

  createReview(req: OfferReviewRequest): Observable<OfferReviewResponse> {
    return this.http.post<OfferReviewResponse>(this.reviewsBase, req);
  }

  getReviewsByOffer(offerId: number): Observable<OfferReviewResponse[]> {
    return this.http.get<OfferReviewResponse[]>(`${this.offersBase}/${offerId}/reviews`);
  }

  /** Returns true if the current user has already reviewed this offer. */
  hasReviewed(offerId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.offersBase}/${offerId}/reviews/me`);
  }
}
