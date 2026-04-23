import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/* =========================
   🔹 DTO pour l'offre
========================= */
export interface OfferDto {
  title: string;
  discountPercentage: number;
  startDate: string; // ISO string (LocalDateTime côté backend)
  endDate: string;
}

/* =========================
   🔹 SubscriptionPlan (UPDATED)
   👉 rien cassé, juste ajouté activeOffer
========================= */
export interface SubscriptionPlan {
  idSubscriptionPlan?: number;
  name: string;
  description?: string;
  price: number;
  durationInDays: number;
  status: 'ACTIVE' | 'INACTIVE';
  subscribersCount?: number;

  // ✅ NOUVEAU (optionnel → ne casse rien)
  activeOffer?: OfferDto;
}

@Injectable({ providedIn: 'root' })
export class SubscriptionPlanService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/subscriptionPlans`;

  // 🔹 Récupérer tous les plans (ancien endpoint)
  getAll(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(this.apiUrl);
  }

  // 🔹 Récupérer un plan par ID
  getById(id: number): Observable<SubscriptionPlan> {
    return this.http.get<SubscriptionPlan>(`${this.apiUrl}/${id}`);
  }

  // 🔥 IMPORTANT : endpoint avec subscribersCount + activeOffer
  getAllWithCount(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(`${this.apiUrl}/withCount`);
  }
}
