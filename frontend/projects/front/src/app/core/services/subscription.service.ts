import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SubscriptionPlan } from './subscription-plan.service';
import { map } from 'rxjs/operators';

export interface Subscription {
  idSubscription?: number;
  userId?: number;
  subscriptionPlan: SubscriptionPlan;
  startDate?: string;
  endDate?: string;
  status?: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiBaseUrl}/subscriptions`;

  // 🔹 Headers JWT
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.session()?.token;
    return token
      ? { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) }
      : { headers: new HttpHeaders() };
  }

  // 🔹 1️⃣ Validation abonnement
  validateSubscription(planId: number): Observable<{ valid: boolean; message: string }> {
    return this.http.post<{ valid: boolean; message: string }>(
      `${this.apiUrl}/validate`,
      { planId },
      this.getAuthHeaders()
    );
  }

  // 🔹 2️⃣ Stripe Checkout
  createCheckoutSession(planId: number): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(
      `${this.apiUrl}/confirm-checkout`,
      { planId },
      this.getAuthHeaders()
    );
  }

  // 🔹 3️⃣ Après paiement
  createAfterCheckout(planId: number): Observable<Subscription> {
    return this.http.post<Subscription>(
      `${this.apiUrl}/create-after-checkout`,
      { planId },
      this.getAuthHeaders()
    );
  }

  // 🔹 4️⃣ Récupérer les abonnements d’un utilisateur
  getByUser(userId: number): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(
      `${this.apiUrl}/user/${userId}`,
      this.getAuthHeaders()
    );
  }

  // 🔹 5️⃣ Récupérer l’abonnement actif
  getActiveSubscription(): Observable<Subscription | null> {
    const userId = this.authService.session()?.userId;
    if (!userId) {
      throw new Error("Utilisateur non connecté");
    }

    return this.http.get<Subscription[]>(
      `${this.apiUrl}/user/${userId}`,
      this.getAuthHeaders()
    ).pipe(
      map(subs => subs.find(s => s.status === 'ACTIVE') || null)
    );
  }

  // 🔹 6️⃣ Annuler un abonnement
  cancelSubscription(subscriptionId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/user/cancel/${subscriptionId}`,
      this.getAuthHeaders()
    );
  }

getHistory(): Observable<Subscription[]> {
  return this.http.get<Subscription[]>(`${this.apiUrl}/my-history`, this.getAuthHeaders());
}
 // 🔹 7️⃣ Récupérer la recommandation IA du plan
  getMyPlanRecommendation(): Observable<{ recommended_plan: string }> {
    return this.http.get<{ recommended_plan: string }>(
      `${environment.apiBaseUrl}/recommendation/my-plan`,
      this.getAuthHeaders()
    );
  }

}
