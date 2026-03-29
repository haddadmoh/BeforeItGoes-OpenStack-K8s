import { Injectable } from '@angular/core';
import { Client, Message } from '@stomp/stompjs';
import SockJS from 'sockjs-client';import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { Notification } from './notification.service';
import { environment } from '../../../environments/environment'; // ✅

@Injectable({ providedIn: 'root' })
export class RealtimeNotificationService {
  private client!: Client;
  private notificationsSubject = new Subject<Notification>();
  public notifications$ = this.notificationsSubject.asObservable();

  constructor(private authService: AuthService) {
    this.connect();
  }

  private connect() {
    this.client = new Client({
      webSocketFactory: () => new SockJS(`${environment.apiBaseUrl}/ws-notifications`), // ✅
      reconnectDelay: 5000,
    });

    this.client.onConnect = () => {
      console.log('✅ Connecté au WebSocket notifications');
      const userId = this.authService.session()?.userId;
      if (!userId) return;

      this.client.subscribe(`/topic/notifications/${userId}`, (message: Message) => {
        const notif: Notification = JSON.parse(message.body);
        console.log('Nouvelle notification reçue:', notif);
        this.notificationsSubject.next(notif);
      });
    };

    this.client.activate();
  }
}
