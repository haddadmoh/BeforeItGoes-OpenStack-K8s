// src/app/core/services/notification-socket.service.ts
import { Injectable, inject } from '@angular/core';
import { Client, IMessage, Stomp, StompHeaders } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Observable, Subject } from 'rxjs';
import { Notification } from './notification.service';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class NotificationSocketService {
  private stompClient!: Client;
  private notificationSubject = new Subject<Notification>();
  private readonly authService = inject(AuthService);

  /**
   * 🔹 Connexion WebSocket avec STOMP + token JWT
   */
  connect(): void {
    // ⚠ Fix global pour SockJS
    (window as any).global = window;

    // 🔹 Création de la connexion SockJS
    const socket = new SockJS(
      `${environment.apiBaseUrl.replace(/\/$/, '')}/ws-notifications`
    );
    this.stompClient = Stomp.over(socket);

    // 🔹 Désactiver debug console
    this.stompClient.debug = () => {};

    // 🔹 Headers STOMP avec JWT
    const token = this.authService.session()?.token || '';
    const connectHeaders: StompHeaders = {};
    if (token) {
      connectHeaders['Authorization'] = `Bearer ${token}`;
    }

    // 🔹 Connexion
    this.stompClient.onConnect = (frame) => {
      console.log('WebSocket connecté:', frame);

      // 🔹 Souscrire aux notifications pour l’utilisateur connecté
      this.stompClient.subscribe(
        '/topic/notifications',
        (message: IMessage) => {
          if (message.body) {
            const notif: Notification = JSON.parse(message.body);
            this.notificationSubject.next(notif);
          }
        },
        connectHeaders
      );
    };

    this.stompClient.onStompError = (frame) => {
      console.error('Erreur STOMP:', frame);
    };

    // 🔹 Activation du client
    this.stompClient.activate();
  }

  /**
   * 🔹 Observable pour écouter notifications en temps réel
   */
  onNotification(): Observable<Notification> {
    return this.notificationSubject.asObservable();
  }

  /**
   * 🔹 Déconnexion propre
   */
  disconnect(): void {
    if (this.stompClient && this.stompClient.active) {
      this.stompClient.deactivate();
      console.log('WebSocket déconnecté');
    }
  }
}
