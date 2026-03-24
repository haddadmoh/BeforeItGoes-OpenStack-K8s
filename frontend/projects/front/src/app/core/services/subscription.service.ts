import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { SubscriptionPlan } from './subscription-plan.service';

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiBaseUrl}/subscriptions`;

  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.session()?.token;
    return token
      ? { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) }
      : { headers: new HttpHeaders() };
  }

  // 🔹 Créer une session Stripe Checkout
  createCheckoutSession(planId: number): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(
      `${this.apiUrl}/confirm-checkout`,
      { planId },
      this.getAuthHeaders()
    );
  }

  // 🔹 Valider un abonnement
  validateSubscription(planId: number): Observable<{ valid: boolean; message: string }> {
    return this.http.post<{ valid: boolean; message: string }>(
      `${this.apiUrl}/validate`,
      { planId },
      this.getAuthHeaders()
    );
  }
}
