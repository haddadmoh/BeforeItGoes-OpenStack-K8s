import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Offer, OfferFilters, OfferFormValue, OfferQueryResponse } from '../models/offer.model';

interface SpringPageResponse<T> {
  content?: T[];
  number?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
}

@Injectable({ providedIn: 'root' })
export class OfferService {
  private readonly http = inject(HttpClient);
  private readonly offersUrl = `${environment.apiBaseUrl}/offers`;

  getOffers(filters?: OfferFilters): Observable<OfferQueryResponse> {
    let params = new HttpParams();

    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    if (filters?.page !== undefined) {
      params = params.set('page', String(filters.page));
    }
    if (filters?.size !== undefined) {
      params = params.set('size', String(filters.size));
    }

    return this.http
      .get<SpringPageResponse<Offer> | Offer[]>(this.offersUrl, { params })
      .pipe(
        map((response) =>
          this.normalizeOfferPage(response, filters?.page ?? 0, filters?.size ?? 10),
        ),
      );
  }

  getOfferById(id: number): Observable<Offer> {
    return this.http.get<Offer>(`${this.offersUrl}/${id}`);
  }

  createOffer(payload: OfferFormValue, imageFile?: File | null): Observable<Offer> {
    return this.http.post<Offer>(this.offersUrl, this.toMultipartFormData(payload, imageFile));
  }

  updateOffer(id: number, payload: OfferFormValue, imageFile?: File | null): Observable<Offer> {
    return this.http.put<Offer>(
      `${this.offersUrl}/${id}`,
      this.toMultipartFormData(payload, imageFile),
    );
  }

  deleteOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.offersUrl}/${id}`);
  }

  private normalizeOfferPage(
    response: SpringPageResponse<Offer> | Offer[],
    fallbackPage: number,
    fallbackSize: number,
  ): OfferQueryResponse {
    if (Array.isArray(response)) {
      return {
        content: response,
        number: fallbackPage,
        size: fallbackSize,
        totalElements: response.length,
        totalPages: response.length === 0 ? 0 : 1,
      };
    }

    const content = response.content ?? [];
    return {
      content,
      number: response.number ?? fallbackPage,
      size: response.size ?? fallbackSize,
      totalElements: response.totalElements ?? content.length,
      totalPages: response.totalPages ?? (content.length === 0 ? 0 : 1),
    };
  }

  private toMultipartFormData(payload: OfferFormValue, imageFile?: File | null): FormData {
    const formData = new FormData();

    formData.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

    if (imageFile) {
      formData.append('imageUrl', imageFile);
    }

    return formData;
  }
}
