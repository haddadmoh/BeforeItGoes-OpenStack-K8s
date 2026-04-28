import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export type AdminSubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED';

export interface AdminSubscription {
  id: number;
  userId: number;
  userFullName: string;
  userEmail: string;
  userRole: string;
  planId: number;
  planName: string;
  price: number;
  startDate: string;
  endDate: string;
  status: AdminSubscriptionStatus;
}

export interface AdminSubscriptionPage {
  content: AdminSubscription[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface AdminSubscriptionFilters {
  user?: string | null;
  plan?: string | null;
  status?: AdminSubscriptionStatus | '' | null;
  fromDate?: string | null;
  toDate?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AdminSubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/admin/subscriptions`;

  getSubscriptions(filters: AdminSubscriptionFilters, page = 0, size = 10): Observable<AdminSubscriptionPage> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));

    if (filters.user?.trim()) params = params.set('user', filters.user.trim());
    if (filters.plan?.trim()) params = params.set('plan', filters.plan.trim());
    if (filters.status) params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', `${filters.fromDate}T00:00:00`);
    if (filters.toDate) params = params.set('toDate', `${filters.toDate}T23:59:59`);

    return this.http.get<AdminSubscriptionPage>(this.apiUrl, { params });
  }

  cancel(id: number): Observable<AdminSubscription> {
    return this.http.patch<AdminSubscription>(`${this.apiUrl}/${id}/cancel`, {});
  }

  updateStatus(id: number, status: AdminSubscriptionStatus): Observable<AdminSubscription> {
    return this.http.patch<AdminSubscription>(`${this.apiUrl}/${id}/status`, { status });
  }
}
