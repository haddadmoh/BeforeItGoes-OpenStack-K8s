import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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

export interface ReviewPage {
  content: OfferReviewResponse[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly base = `${environment.apiBaseUrl}/reviews`;

  constructor(private http: HttpClient) {}

  createReview(req: OfferReviewRequest): Observable<OfferReviewResponse> {
    return this.http.post<OfferReviewResponse>(this.base, req);
  }

  getReviewsByOffer(offerId: number, page = 0, size = 10): Observable<ReviewPage> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ReviewPage>(`${this.base}/offer/${offerId}`, { params });
  }

  getReviewByReservation(reservationId: number): Observable<OfferReviewResponse> {
    return this.http.get<OfferReviewResponse>(`${this.base}/reservation/${reservationId}`);
  }

  hasReviewed(reservationId: number): Observable<{ reviewed: boolean }> {
    return this.http.get<{ reviewed: boolean }>(`${this.base}/reservation/${reservationId}/exists`);
  }
}
