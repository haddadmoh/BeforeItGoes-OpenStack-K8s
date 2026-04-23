import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {

  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  // 🔹 URL du backend pour Stripe Checkout Session
  private readonly apiUrl = `${environment.apiBaseUrl}/subscriptions`;

  /**
   * 🔹 Génère les headers avec JWT si l'utilisateur est connecté
   */
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.session()?.token;

    if (!token) {
      throw new Error("Vous devez être connecté pour effectuer un paiement !");
    }

    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      })
    };
  }

  /**
   * 🔹 Crée une session Stripe Checkout côté backend
   * Le backend renvoie { url: string } correspondant à l'URL de la session Stripe
   */
  createPaymentIntent(planId: number): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(
      `${this.apiUrl}/confirm-checkout`,
      { planId },
      this.getAuthHeaders()
    );
  }
}
