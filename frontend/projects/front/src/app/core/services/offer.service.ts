import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { OfferDto } from '../models/offer.model';

interface OfferPageResponse {
  content: OfferDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class OfferService {
  private readonly http = inject(HttpClient);
  private readonly offerUrl = `${environment.apiBaseUrl}/marketplace/offers`;

  getAll(page = 0, size = 100, search?: string): Observable<OfferPageResponse> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (search) params = params.set('search', search);
    return this.http.get<OfferPageResponse>(this.offerUrl, { params });
  }
}
