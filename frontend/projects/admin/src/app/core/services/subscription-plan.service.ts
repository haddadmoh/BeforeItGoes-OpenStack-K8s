import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SubscriptionPlan {
  idSubscriptionPlan?: number;
  name: string;
  description?: string;
  price: number;
  durationInDays: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
  updatedAt?: string;
  subscribersCount?: number;

    activeOffer?: {
    discountPercentage: number;
    startDate: string;
    endDate: string;
    title: string;
  };
}

@Injectable({ providedIn: 'root' })
export class SubscriptionPlanService {
  private readonly http = inject(HttpClient);
 private readonly apiUrl = `${environment.apiBaseUrl}/subscriptionPlans`;

  getAll(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(this.apiUrl);
  }

  getById(id: number): Observable<SubscriptionPlan> {
    return this.http.get<SubscriptionPlan>(`${this.apiUrl}/${id}`);
  }

  create(plan: SubscriptionPlan): Observable<SubscriptionPlan> {
    return this.http.post<SubscriptionPlan>(this.apiUrl, plan);
  }

  update(id: number, plan: SubscriptionPlan): Observable<SubscriptionPlan> {
    return this.http.put<SubscriptionPlan>(`${this.apiUrl}/${id}`, plan);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  toggleStatus(id: number): Observable<SubscriptionPlan> {
    return this.http.patch<SubscriptionPlan>(`${this.apiUrl}/${id}/toggle-status`, {});
  }
  getAllWithOffers() {
  return this.http.get<SubscriptionPlan[]>(`${this.apiUrl}/withCount`);
}
}
