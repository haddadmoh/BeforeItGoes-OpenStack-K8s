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
    subscribersCount?: number;

}

@Injectable({ providedIn: 'root' })
export class SubscriptionPlanService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/subscriptionPlans`;

  // 🔹 Récupérer tous les plans
  getAll(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(this.apiUrl);
  }


  // 🔹 Récupérer un plan par ID
  getById(id: number): Observable<SubscriptionPlan> {
    return this.http.get<SubscriptionPlan>(`${this.apiUrl}/${id}`);
  }

  getAllWithCount(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(`${this.apiUrl}/withCount`);
  }
}
