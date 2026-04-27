import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type DonationStatus = 'EN_ATTENTE' | 'ACCEPTEE' | 'LIVREE' | 'ANNULEE';

export interface DonationDto {
  id: number;
  quantity: number;
  associationName: string;
  status: DonationStatus;
  createdAt: string;
  offer: { id: number; title: string } | null;
  vendor: { id: number; fullName: string; email: string } | null;
}

export interface DonationPageResponse {
  content: DonationDto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class DonationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/donations`;

  getAll(page = 0, size = 10, status = ''): Observable<DonationPageResponse> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (status) params = params.set('status', status);
    return this.http.get<DonationPageResponse>(this.baseUrl, { params });
  }

  getById(id: number): Observable<DonationDto> {
    return this.http.get<DonationDto>(`${this.baseUrl}/${id}`);
  }

  changerStatus(id: number, status: DonationStatus): Observable<DonationDto> {
    const params = new HttpParams().set('status', status);
    return this.http.put<DonationDto>(
      `${this.baseUrl}/${id}/status`,
      null,
      { params }
    );
  }
}