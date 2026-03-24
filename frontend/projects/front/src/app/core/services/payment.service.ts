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

  // URL du backend pour les paiements
  private readonly apiUrl = `${environment.apiBaseUrl}/payments`;

  /**
   * 🔹 Génère les headers avec JWT si l'utilisateur est connecté
   */
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.session()?.token;

    if (!token) {
      // Si pas de token, on lève une erreur pour forcer la connexion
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
   * 🔹 Crée un PaymentIntent côté backend (Stripe)
   */
 createPaymentIntent(planId: number): Observable<any> {
   console.log('JWT envoyé au backend :', this.authService.session()?.token);
  return this.http.post<any>(
    `${this.apiUrl}/create-payment-intent`,
    { planId }, // JSON body
    this.getAuthHeaders() // JWT header
  );
}
}
