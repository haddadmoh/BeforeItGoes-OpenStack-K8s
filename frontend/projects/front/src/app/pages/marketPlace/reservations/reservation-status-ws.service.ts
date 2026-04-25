import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { Client, IMessage } from '@stomp/stompjs';
import { AuthService } from '../../../auth/services/auth.service';
import { environment } from '../../../../environments/environment';

export interface ReservationStatusEvent {
  reservationId: number;
  newStatus:     string;
  offerTitle:    string;
  message:       string;
  timestamp:     string;
}

/**
 * Service léger qui réutilise le même pattern que NotificationService
 * mais s'abonne à /user/queue/reservation-status pour les mises à jour
 * de statut en temps réel.
 *
 * Cycle de vie : appelé par ReservationsComponent (ngOnInit / ngOnDestroy).
 */
@Injectable({ providedIn: 'root' })
export class ReservationStatusWsService implements OnDestroy {

  private readonly wsBaseUrl = environment.wsBaseUrl;

  private stompClient: Client | null = null;
  private connected   = false;
  private connecting  = false;

  // Le composant s'abonne à cet Observable pour recevoir les événements
  private statusEvents$ = new Subject<ReservationStatusEvent>();

  constructor(
    private authService: AuthService,
    private ngZone: NgZone,
  ) {}

  /** Retourne l'Observable des événements de statut */
  onStatusChange(): Observable<ReservationStatusEvent> {
    return this.statusEvents$.asObservable();
  }

  /** Démarre la connexion WebSocket (idempotent) */
  connect(): void {
    if (this.connected || this.connecting) return;

    const token = this.authService.getToken();
    if (!token) {
      console.warn('⚠️ ReservationStatusWsService: no token, skipping WS');
      return;
    }

    this.connecting = true;

    this.stompClient = new Client({
      brokerURL: `${this.wsBaseUrl}?token=${token}`,

      // Même réglages que NotificationService : pas de heartbeat
      reconnectDelay:    500,
      heartbeatIncoming: 0,
      heartbeatOutgoing: 0,

      onConnect: () => {
        this.connected  = true;
        this.connecting = false;
        console.log('📡 ReservationStatusWS connected');

        // S'abonne à la queue privée du client connecté
        this.stompClient!.subscribe(
          '/user/queue/reservation-status',
          (msg: IMessage) => {
            const event: ReservationStatusEvent = JSON.parse(msg.body);
            console.log('🔄 Status update received:', event);
            this.ngZone.run(() => this.statusEvents$.next(event));
          },
        );
      },

      onDisconnect: () => {
        this.connected  = false;
        this.connecting = false;
        console.log('📡 ReservationStatusWS disconnected — will retry...');
      },

      onStompError: (frame) => {
        this.connected  = false;
        this.connecting = false;
        console.error('❌ ReservationStatusWS STOMP error:', frame.headers['message']);
      },

      onWebSocketError: (e) => {
        this.connected  = false;
        this.connecting = false;
        console.error('❌ ReservationStatusWS WebSocket error:', e);
      },
    });

    this.stompClient.activate();
  }

  /** Ferme la connexion proprement */
  disconnect(): void {
    this.stompClient?.deactivate();
    this.stompClient = null;
    this.connected   = false;
    this.connecting  = false;
    console.log('📡 ReservationStatusWS disconnected manually');
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
