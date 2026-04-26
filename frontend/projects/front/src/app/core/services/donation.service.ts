import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type DonationStatus = 'EN_ATTENTE' | 'ACCEPTEE' | 'LIVREE' | 'ANNULEE' | 'EXPIREE';

// ✅ Unité de mesure
export type DonationUnit = 'KG' | 'PIECES' | 'LITERS' | 'PORTIONS';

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
  unit: DonationUnit;                  // ✅
  pickupDate: string | null;           // ✅
  notes: string | null;                // ✅
  cancellationReason: string | null;   // ✅
  associationName: string;             // legacy
  association: AssociationDto | null;
  status: DonationStatus;
  createdAt: string;
  updatedAt: string | null;            // ✅
  deliveredAt: string | null;          // ✅
  offer: { id: number; title: string } | null;
  vendor: { id: number; fullName: string } | null;
}

// ✅ DTO de création enrichi
export interface CreateDonationDto {
  quantity: number;
  unit?: DonationUnit;
  pickupDate?: string | null;
  notes?: string | null;
}

export interface DonationPageResponse {
  content: DonationDto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface WeeklyGoalDto {
  goalKg: number;
  currentKg: number;
  remainingKg: number;
  progressPercent: number;
  daysRemaining: number;
  previousWeekKg: number;
  motivationalMessage: string;
  goalReached: boolean;
  isManual: boolean;
}

export interface ImpactDto {
  totalKg: number;
  monthKg: number;
  totalMeals: number;
  totalCo2Kg: number;
  totalWaterLiters: number;
  equivalentCarKm: number;
  totalDonations: number;
  totalAssociationsHelped: number;
  impactLevel: string;
  motivationalMessage: string;
}

@Injectable({ providedIn: 'root' })
export class DonationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/donations`;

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

  private readonly impactUrl = `${environment.apiBaseUrl}/api/impact`;

// ✅ Récupère l'impact du vendor
getVendorImpact(vendorId: number): Observable<ImpactDto> {
  return this.http.get<ImpactDto>(`${this.impactUrl}/vendor/${vendorId}`);
}

  // ✅ Reason optionnel — obligatoire si ANNULEE
  changerStatus(
    id: number,
    status: DonationStatus,
    reason?: string
  ): Observable<DonationDto> {
    let params = new HttpParams().set('status', status);
    if (reason) {
      params = params.set('reason', reason);
    }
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
  // ✅ Recherche avancée avec filtres
searchByVendor(
  vendorId: number,
  filters: {
    search?: string;
    status?: DonationStatus | null;
    associationId?: number | null;
    fromDate?: string | null;
    toDate?: string | null;
  },
  page = 0,
  size = 5,
  sortBy = 'createdAt',
  sortDir: 'asc' | 'desc' = 'desc'
): Observable<DonationPageResponse> {
  let params = new HttpParams()
    .set('page', String(page))
    .set('size', String(size))
    .set('sortBy', sortBy)
    .set('sortDir', sortDir);

  if (filters.search?.trim()) {
    params = params.set('search', filters.search.trim());
  }
  if (filters.status) {
    params = params.set('status', filters.status);
  }
  if (filters.associationId) {
    params = params.set('associationId', String(filters.associationId));
  }
  if (filters.fromDate) {
    params = params.set('fromDate', filters.fromDate);
  }
  if (filters.toDate) {
    params = params.set('toDate', filters.toDate);
  }

  return this.http.get<DonationPageResponse>(
    `${this.baseUrl}/vendor/${vendorId}/search`,
    { params }
  );
}

private readonly weeklyGoalUrl = `${environment.apiBaseUrl}/api/vendor-goals`;

// ✅ Widget d'objectif hebdomadaire
getWeeklyGoalWidget(vendorId: number): Observable<WeeklyGoalDto> {
  return this.http.get<WeeklyGoalDto>(`${this.weeklyGoalUrl}/${vendorId}/widget`);
}

// ✅ Mise à jour manuelle de l'objectif
updateWeeklyGoal(vendorId: number, goalKg: number): Observable<WeeklyGoalDto> {
  return this.http.put<WeeklyGoalDto>(
    `${this.weeklyGoalUrl}/${vendorId}/goal`,
    { goalKg }
  );
}

// ✅ Reset vers l'objectif auto-calculé
resetWeeklyGoal(vendorId: number): Observable<WeeklyGoalDto> {
  return this.http.post<WeeklyGoalDto>(`${this.weeklyGoalUrl}/${vendorId}/reset`, {});
}
}