import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { NotificationDTO } from '../../../../pages/marketPlace/offers/models/Notification.model';
import { AuthService } from '../../../../auth/services/auth.service';
import { environment } from '../../../../../environments/environment';

// ── SockJS + STOMP (installés via npm) ──────────────────
// npm install sockjs-client @stomp/stompjs
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private readonly apiUrl = `${environment.apiBaseUrl}/notifications`;
  private readonly wsUrl  = environment.wsBaseUrl;

  // ── State ────────────────────────────────────────────
  private notifications$ = new BehaviorSubject<NotificationDTO[]>([]);
  private unreadCount$ = new BehaviorSubject<number>(0);

  // ── WebSocket client ─────────────────────────────────
  private stompClient!: Client;
  private connected = false;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  // ── Observables publics ──────────────────────────────

  getNotifications(): Observable<NotificationDTO[]> {
    return this.notifications$.asObservable();
  }

  getUnreadCount(): Observable<number> {
    return this.unreadCount$.asObservable();
  }

  // ── Connexion WebSocket ──────────────────────────────

  connect(): void {
    if (this.connected) return;

    const token = this.authService.getToken();
    const userId = this.authService.getCurrentUser()?.userId;
    if (!token || !userId) return;

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(this.wsUrl),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,

      onConnect: () => {
        this.connected = true;
        console.log('🔔 WebSocket connected');

        // ✅ S'abonner aux notifications de l'utilisateur connecté
        this.stompClient.subscribe(`/user/${userId}/queue/notifications`, (message: IMessage) => {
          const notif: NotificationDTO = JSON.parse(message.body);
          this.addNotification(notif);
        });

        // Charger les notifications existantes depuis l'API REST
        this.loadNotifications();
      },

      onDisconnect: () => {
        this.connected = false;
        console.log('🔕 WebSocket disconnected');
      },

      onStompError: (frame) => {
        console.error('❌ STOMP error:', frame);
      },
    });

    this.stompClient.activate();
  }

  // ── Déconnexion ──────────────────────────────────────

  disconnect(): void {
    if (this.stompClient && this.connected) {
      this.stompClient.deactivate();
      this.connected = false;
    }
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

  // ── Marquer une notification comme lue ───────────────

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
