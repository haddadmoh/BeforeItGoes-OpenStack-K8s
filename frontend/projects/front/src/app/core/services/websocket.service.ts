import { Injectable, inject, OnDestroy } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

export interface NotificationDto {
  type: string;
  message: string;
  reclamationId: number;
  status: string;
  timestamp: string;
}

@Injectable({ providedIn: 'root' })
export class WebsocketService implements OnDestroy {
  private readonly authService = inject(AuthService);
  private client: Client | null = null;

  private readonly notificationSubject = new Subject<NotificationDto>();
  readonly notifications$ = this.notificationSubject.asObservable();

  connect(): void {
    const token = this.authService.getToken();
    console.log('🔌 Token:', token ? 'found' : 'NOT FOUND');
    if (!token || this.client?.connected) return;

    

    this.client = new Client({
      // ✅ SockJS avec fix global
      webSocketFactory: () =>
        new SockJS(`${environment.apiBaseUrl}/ws?token=${token}`),

      onConnect: () => {
        console.log('✅ WebSocket connected');
        this.subscribeToNotifications();
      },

      onDisconnect: () => {
        console.log('❌ WebSocket disconnected');
      },

      onStompError: (frame) => {
        console.error('❌ WebSocket error:', frame);
      },

      reconnectDelay: 5000,
    });

    this.client.activate();
  }

  disconnect(): void {
    if (this.client?.connected) {
      this.client.deactivate();
      this.client = null;
    }
  }

  private subscribeToNotifications(): void {
    if (!this.client?.connected) return;

    this.client.subscribe('/user/queue/notifications', (message: IMessage) => {
      try {
        const notification: NotificationDto = JSON.parse(message.body);
        console.log('📨 Notification received:', notification);
        this.notificationSubject.next(notification);
      } catch (e) {
        console.error('Error parsing notification:', e);
      }
    });
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  
}