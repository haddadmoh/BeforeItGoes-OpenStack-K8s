import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OfferPlan } from '../models/offer-plan.model';
import { AuthService } from './auth.service';  // <-- import du AuthService
import { tap } from 'rxjs/operators';
@Injectable({ providedIn: 'root' })
export class OfferService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiBaseUrl}/offers`;

  private getHeaders(): { headers: HttpHeaders } {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('Utilisateur non authentifié');
    }
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      })
    };
  }

  createOffer(offer: OfferPlan): Observable<OfferPlan> {
  console.log('Données envoyées au backend :', offer);  // 🔹 Affiche ce que tu envoies
  console.log('Headers envoyés :', this.getHeaders()); // 🔹 Vérifie le token

  return this.http.post<OfferPlan>(this.apiUrl, offer, this.getHeaders())
    .pipe(
      tap({
        next: (res) => console.log('Réponse du backend :', res), // 🔹 Réponse OK
        error: (err) => console.error('Erreur backend :', err)   // 🔹 Si erreur
      })
    );
}

  getAll(): Observable<OfferPlan[]> {
    return this.http.get<OfferPlan[]>(this.apiUrl, this.getHeaders());
  }

  getById(id: number): Observable<OfferPlan> {
    return this.http.get<OfferPlan>(`${this.apiUrl}/${id}`, this.getHeaders());
  }

  update(id: number, offer: OfferPlan): Observable<OfferPlan> {
    return this.http.put<OfferPlan>(`${this.apiUrl}/${id}`, offer, this.getHeaders());
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, this.getHeaders());
  }
}
