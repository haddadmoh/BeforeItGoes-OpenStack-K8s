import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OfferRequestDTO, OfferResponseDTO } from '../models/offer.model';

@Injectable({
  providedIn: 'root'
})
export class OfferService {

  private readonly baseUrl = 'http://localhost:8089/backend/offers';

  constructor(private http: HttpClient) {}

  createOffer(vendorId: number, offer: OfferRequestDTO, image?: File): Observable<OfferResponseDTO> {
    const formData = new FormData();

    // ✅ Envoyer le JSON avec Content-Type: application/json
    const blob = new Blob([JSON.stringify(offer)], { type: 'application/json' });
    formData.append('data', blob);

    if (image) {
      formData.append('imageUrl', image);
    }

    return this.http.post<OfferResponseDTO>(`${this.baseUrl}/${vendorId}`, formData);
  }

  getAllOffers(): Observable<OfferResponseDTO[]> {
    return this.http.get<OfferResponseDTO[]>(this.baseUrl);
  }

  getOfferById(id: number): Observable<OfferResponseDTO> {
    return this.http.get<OfferResponseDTO>(`${this.baseUrl}/${id}`);
  }

  updateOffer(id: number, offer: Partial<OfferRequestDTO>, image?: File): Observable<OfferResponseDTO> {
    const formData = new FormData();

    // ✅ Même fix pour l'update
    const blob = new Blob([JSON.stringify(offer)], { type: 'application/json' });
    formData.append('data', blob);

    if (image) {
      formData.append('imageUrl', image);
    }

    return this.http.put<OfferResponseDTO>(`${this.baseUrl}/${id}`, formData);
  }

  deleteOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}