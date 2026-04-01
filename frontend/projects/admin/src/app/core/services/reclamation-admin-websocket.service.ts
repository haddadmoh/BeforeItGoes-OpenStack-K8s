import { inject, Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export interface ReclamationAdminNotificationDto {
  type: string;
  message: string;
  reclamationId: number;
  status: string;
  timestamp: string;
}

@Injectable({ providedIn: 'root' })
export class ReclamationAdminWebsocketService {
  private readonly authService = inject(AuthService);
  private client: Client | null = null;

  private readonly _notifications = new Subject<ReclamationAdminNotificationDto>();
  readonly notifications$ = this._notifications.asObservable();

  connect(): void {
    if (this.client?.active) return;

    const token = this.authService.session()?.token;
    if (!token) return;

    this.client = new Client({
      webSocketFactory: () =>
        new SockJS(`${environment.apiBaseUrl}/ws?token=${token}`),
      reconnectDelay: 5000,
      onConnect: () => {
        this.client?.subscribe(
          '/topic/admin-notifications',
          (msg: IMessage) => {
            try {
              const notif: ReclamationAdminNotificationDto = JSON.parse(msg.body);
              this._notifications.next(notif);
            } catch (e) {
              console.error('ReclamationAdminWebsocket parse error', e);
            }
          }
        );
      },
    });

    this.client.activate();
  }

  disconnect(): void {
    this.client?.deactivate();
    this.client = null;
  }
}