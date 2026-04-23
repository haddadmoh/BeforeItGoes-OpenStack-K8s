// src/app/core/services/notification.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service'; // ⚠ Assure-toi que le chemin est correct

export interface Notification {
  id: number;
  message: string;
  dateExpiration: string;
  isRead: boolean;
  subscriptionId: number;
  type: 'EXPIRATION' | 'RENEWAL_SUCCESS';
  userId: number; // 🔹 ajouté pour correspondre au DTO backend
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private apiUrl = `${environment.apiBaseUrl}/api/notifications`;

  // 🔹 Récupérer toutes les notifications d’un utilisateur avec JWT
  getUserNotifications(userId: number): Observable<Notification[]> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.session()?.token || ''}`
    });
    return this.http.get<Notification[]>(`${this.apiUrl}/users/${userId}`, { headers });
  }

  // 🔹 Récupérer uniquement les notifications non lues
  getUserUnreadNotifications(userId: number): Observable<Notification[]> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.session()?.token || ''}`
    });
    return this.http.get<Notification[]>(`${this.apiUrl}/users/${userId}/unread`, { headers });
  }

  // 🔹 Marquer une notification comme lue
  markAsRead(notificationId: number): Observable<void> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.session()?.token || ''}`
    });
    return this.http.put<void>(`${this.apiUrl}/${notificationId}/read`, {}, { headers });
  }
}
