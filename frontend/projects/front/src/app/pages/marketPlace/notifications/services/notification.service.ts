import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { NotificationDTO } from '../models/notification.model';
import { AuthService } from '../../../../auth/services/auth.service';
import { environment } from '../../../../../environments/environment';
import { Client, IMessage } from '@stomp/stompjs';

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private readonly apiUrl    = `${environment.apiBaseUrl}/notifications`;
  private readonly wsBaseUrl = environment.wsBaseUrl;

  // ── State ────────────────────────────────────────────
  private notifications$ = new BehaviorSubject<NotificationDTO[]>([]);
  private unreadCount$ = new BehaviorSubject<number>(0);

  // ── WebSocket ────────────────────────────────────────
  private stompClient: Client | null = null;
  private connected = false;
  private connecting = false;
  private userEmail: string | null = null; // ✅ stocker pour re-souscription

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private ngZone: NgZone,
  ) {}

  // ── Observables publics ──────────────────────────────

  getNotifications(): Observable<NotificationDTO[]> {
    return this.notifications$.asObservable();
  }

  getUnreadCount(): Observable<number> {
    return this.unreadCount$.asObservable();
  }

  isConnected(): boolean {
    return this.connected;
  }

  // ── Extraire userId depuis le JWT ─────────────────────

  private getUserIdFromToken(token: string): number | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId ?? payload.id ?? null;
    } catch {
      return null;
    }
  }

  // ── Extraire email depuis le JWT (= Principal name Spring) ──────

  private getUserEmailFromToken(token: string): string | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.sub ?? null;
    } catch {
      return null;
    }
  }

  // ── ✅ Connexion WebSocket sans heartbeat ─────────────

  connect(): void {
    if (this.connected || this.connecting) {
      console.log('⚠️ WebSocket already connected or connecting — skipping');
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      console.warn('⚠️ No token — WebSocket not connected');
      return;
    }

    const userId = this.getUserIdFromToken(token);
    const email = this.getUserEmailFromToken(token);

    if (!userId || !email) {
      console.error('❌ userId or email not found in JWT');
      return;
    }

    this.userEmail = email; // ✅ stocker pour re-souscription
    this.connecting = true;

    if (this.stompClient) {
      this.stompClient.deactivate();
      this.stompClient = null;
    }

    console.log(`🔌 Connecting WebSocket for user #${userId} (${email})...`);

    const brokerURL = `${this.wsBaseUrl}?token=${token}`;

    this.stompClient = new Client({
      brokerURL,

      // ✅ Reconnexion instantanée après déconnexion
      reconnectDelay: 500,

      // ✅ Désactiver heartbeat — cause CloseStatus[code=1002]
      heartbeatIncoming: 0,
      heartbeatOutgoing: 0,

      onConnect: () => {
        this.connected = true;
        this.connecting = false;
        console.log(`🔔 WebSocket connected for user #${userId} (${this.userEmail})`);

        // ✅ S'abonner à chaque connexion/reconnexion
        this.stompClient!.subscribe(
          `/user/queue/notifications`,
          (message: IMessage) => {
            const notif: NotificationDTO = JSON.parse(message.body);
            console.log('📬 New notification received:', notif);
            this.ngZone.run(() => {
              this.addNotification(notif);
            });
          },
        );

        this.loadNotifications();
      },

      onDisconnect: () => {
        this.connected = false;
        this.connecting = false;
        console.log('🔕 WebSocket disconnected — reconnecting...');
      },

      onStompError: (frame) => {
        this.connected = false;
        this.connecting = false;
        console.error('❌ STOMP error:', frame.headers['message']);
      },

      onWebSocketError: (event) => {
        this.connected = false;
        this.connecting = false;
        console.error('❌ WebSocket error:', event);
      },
    });

    this.stompClient.activate();
  }

  // ── Déconnexion ──────────────────────────────────────

  disconnect(): void {
    if (this.stompClient) {
      this.stompClient.deactivate();
      this.stompClient = null;
    }
    this.connected = false;
    this.connecting = false;
    this.userEmail = null;
    console.log('🔕 WebSocket manually disconnected');
  }

  // ── Charger depuis l'API REST ─────────────────────────

  loadNotifications(): void {
    this.http.get<NotificationDTO[]>(this.apiUrl).subscribe({
      next: (notifs) => {
        this.notifications$.next(notifs);
        this.updateUnreadCount(notifs);
      },
      error: (err) => console.error('Failed to load notifications:', err),
    });
  }

  // ── Marquer comme lu ─────────────────────────────────

  markAsRead(id: number): Observable<NotificationDTO> {
    return new Observable((observer) => {
      this.http.put<NotificationDTO>(`${this.apiUrl}/${id}/read`, {}).subscribe({
        next: (updated) => {
          const current = this.notifications$.value.map((n) =>
            n.id === id ? { ...n, isRead: true } : n,
          );
          this.notifications$.next(current);
          this.updateUnreadCount(current);
          observer.next(updated);
          observer.complete();
        },
        error: (err) => observer.error(err),
      });
    });
  }

  // ── Tout marquer comme lu ────────────────────────────

  markAllAsRead(): void {
    this.http.put<void>(`${this.apiUrl}/read-all`, {}).subscribe({
      next: () => {
        const current = this.notifications$.value.map((n) => ({ ...n, isRead: true }));
        this.notifications$.next(current);
        this.unreadCount$.next(0);
      },
      error: (err) => console.error('Failed to mark all as read:', err),
    });
  }

  // ── Helpers privés ───────────────────────────────────

  private addNotification(notif: NotificationDTO): void {
    const current = [notif, ...this.notifications$.value];
    this.notifications$.next(current);
    this.updateUnreadCount(current);
  }

  private updateUnreadCount(notifs: NotificationDTO[]): void {
    this.unreadCount$.next(notifs.filter((n) => !n.isRead).length);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
