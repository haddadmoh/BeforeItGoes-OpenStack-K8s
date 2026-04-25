import { Injectable }        from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable }        from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
  OfferRequestDTO,
  OfferResponseDTO,
  OfferPageResponseDTO,
} from '../models/offer.model';

@Injectable({ providedIn: 'root' })
export class OfferService {

  private readonly baseUrl = `${environment.apiBaseUrl}/offers`;

  constructor(private http: HttpClient) {}

  // ✅ Paginé + search + filter — CLIENT (toutes les offres)
  getOffers(
    page:    number  = 0,
    size:    number  = 9,
    search?: string,
    status?: string
  ): Observable<OfferPageResponseDTO> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (search && search.trim()) params = params.set('search', search.trim());
    if (status && status !== 'ALL') params = params.set('status', status);

    return this.http.get<OfferPageResponseDTO>(this.baseUrl, { params });
  }

  // ✅ Paginé + search + filter — VENDOR (ses propres offres)
  getMyOffers(
    page:    number  = 0,
    size:    number  = 9,
    search?: string,
    status?: string
  ): Observable<OfferPageResponseDTO> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (search && search.trim()) params = params.set('search', search.trim());
    if (status && status !== 'ALL') params = params.set('status', status);

    return this.http.get<OfferPageResponseDTO>(`${this.baseUrl}/my`, { params });
  }

  // ── Autres méthodes existantes ───────────────────────────

  getOfferById(id: number): Observable<OfferResponseDTO> {
    return this.http.get<OfferResponseDTO>(`${this.baseUrl}/${id}`);
  }

  createOffer(offer: OfferRequestDTO, image?: File): Observable<OfferResponseDTO> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(offer)], { type: 'application/json' }));
    if (image) formData.append('imageUrl', image);
    return this.http.post<OfferResponseDTO>(this.baseUrl, formData);
  }

  updateOffer(id: number, offer: Partial<OfferRequestDTO>, image?: File): Observable<OfferResponseDTO> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(offer)], { type: 'application/json' }));
    if (image) formData.append('imageUrl', image);
    return this.http.put<OfferResponseDTO>(`${this.baseUrl}/${id}`, formData);
  }

  deleteOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}