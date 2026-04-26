import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';

export interface AiPricingResponse {
  offerId: number;
  offerTitle: string;
  currentPrice: number;
  suggestedPrice: number;
  changePercent: number;
  reason: string;
  demandLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  peakHours: boolean;
}

export interface AiRecommendedOffer {
  offerId: number;
  title: string;
  category: string;
  discountedPrice: number;
  score: number;
  imageUrl: string | null;
  vendorName: string;
  matchReason: string;
}

export interface AiDispatchResponse {
  deliveryId: number | null;
  driverId: number;
  driverName: string;
  driverRating: number;
  distanceKm: number;
  durationMinutes: number;
  deliveryFee: number;
  routeExplanation: string;
  selectionReason: string;
}

export interface AiEtaRequest {
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  preparationMinutes: number;
}

export interface AiEtaResponse {
  distanceKm: number;
  baseDurationMinutes: number;
  preparationMinutes: number;
  finalEtaMinutes: number;
  finalEtaFormatted: string;
  explanation: string;
  routingMethod: string;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly base = `${environment.apiBaseUrl}/ai`;

  constructor(private http: HttpClient) {}

  getPricing(offerId: number): Observable<AiPricingResponse> {
    return this.http.get<AiPricingResponse>(`${this.base}/pricing/${offerId}`);
  }

  getRecommendations(userId: number): Observable<AiRecommendedOffer[]> {
    return this.http.get<AiRecommendedOffer[]>(`${this.base}/recommend/${userId}`);
  }

  dispatch(reservationId: number): Observable<AiDispatchResponse> {
    return this.http.post<AiDispatchResponse>(`${this.base}/dispatch/${reservationId}`, {});
  }

  computeEta(req: AiEtaRequest): Observable<AiEtaResponse> {
    return this.http.post<AiEtaResponse>(`${this.base}/eta`, req);
  }
}
