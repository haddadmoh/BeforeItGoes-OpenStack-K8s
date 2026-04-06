import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type DonationStatus = 'EN_ATTENTE' | 'ACCEPTEE' | 'LIVREE' | 'ANNULEE';

// ✅ Association dans le DTO
export interface AssociationDto {
  id: number;
  name: string;
  description: string;
  email: string;
  domain: string;
  active: boolean;
}

export interface DonationDto {
  id: number;
  quantity: number;
  associationName: string; // ✅ gardé pour compatibilité
  association: AssociationDto | null; // ✅ nouveau
  status: DonationStatus;
  createdAt: string;
  offer: { id: number; title: string } | null;
  vendor: { id: number; fullName: string } | null;
}

export interface CreateDonationDto {
  quantity: number;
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

  // ✅ associationId ajouté
  create(
    donation: CreateDonationDto,
    vendorId: number,
    offerId: number,
    associationId: number
  ): Observable<DonationDto> {
    const params = new HttpParams()
      .set('vendorId', String(vendorId))
      .set('offerId', String(offerId))
      .set('associationId', String(associationId));
    return this.http.post<DonationDto>(this.baseUrl, donation, { params });
  }

  getByVendor(
    vendorId: number,
    page = 0,
    size = 5
  ): Observable<DonationPageResponse> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    return this.http.get<DonationPageResponse>(
      `${this.baseUrl}/vendor/${vendorId}`,
      { params }
    );
  }

  changerStatus(
    id: number,
    status: DonationStatus
  ): Observable<DonationDto> {
    const params = new HttpParams().set('status', status);
    return this.http.put<DonationDto>(
      `${this.baseUrl}/${id}/status`,
      null,
      { params }
    );
  }

  update(id: number, donation: any): Observable<DonationDto> {
    return this.http.put<DonationDto>(`${this.baseUrl}/${id}`, donation);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  exportPdf(vendorId: number): Observable<Blob> {
    return this.http.get(
      `${this.baseUrl}/vendor/${vendorId}/export-pdf`,
      { responseType: 'blob' }
    );
  }
}