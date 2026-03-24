import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SubscriptionPlan } from './subscription-plan.service';
import { AuthService } from './auth.service'; // pour récupérer le token JWT

export interface Subscription {
  idSubscription?: number;
  userId: number;
  subscriptionPlan: SubscriptionPlan;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiBaseUrl}/subscriptions`;

  // 🔹 Helper pour ajouter le token JWT dans les headers
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.session()?.token;
    return token
      ? { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) }
      : { headers: new HttpHeaders() };
  }

  // 🔹 Créer un abonnement pour un utilisateur
  create(userId: number, planId: number): Observable<Subscription> {
    return this.http.post<Subscription>(
      this.apiUrl,
      { userId, planId },
      this.getAuthHeaders()
    );
  }

  // 🔹 Valider un abonnement (vérifier si l'utilisateur peut souscrire)
  validateSubscription(userId: number, planId: number): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/validate`,
      { userId, planId },
      this.getAuthHeaders() // ajoute automatiquement le JWT
    );
  }

  // 🔹 Récupérer tous les abonnements d’un utilisateur
  getByUser(userId: number): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(
      `${this.apiUrl}/user/${userId}`,
      this.getAuthHeaders()
    );
  }

  // 🔹 Récupérer un abonnement par son ID
  getById(id: number): Observable<Subscription> {
    return this.http.get<Subscription>(
      `${this.apiUrl}/${id}`,
      this.getAuthHeaders()
    );
  }

  // 🔹 Annuler un abonnement
  cancel(id: number): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/${id}/cancel`,
      {},
      this.getAuthHeaders()
    );
  }
}
