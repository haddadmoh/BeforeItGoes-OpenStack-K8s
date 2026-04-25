import {
  Component, Input, OnInit, OnDestroy, ChangeDetectionStrategy,
  ChangeDetectorRef, NgZone,
} from '@angular/core';
import { CommonModule }       from '@angular/common';
import { Client, IMessage }   from '@stomp/stompjs';
import { AuthService }        from '../../../auth/services/auth.service';
import { LivreurGpsService }  from './livreur-gps.service';
import { environment }        from '../../../../environments/environment';

export interface TrackingPoint {
  livreurId:  number;
  deliveryId: number;
  latitude:   number;
  longitude:  number;
  timestamp:  string;
}

@Component({
  selector: 'app-delivery-tracking',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tracking-card">

      <!-- ── En-tête ──────────────────────────────────────── -->
      <div class="tracking-header">
        <span class="dot" [class.dot--live]="isConnected"></span>
        <h3>Suivi livraison #{{ deliveryId }}</h3>
        <span class="badge" [class.badge--live]="isConnected">
          {{ isConnected ? 'EN DIRECT' : 'Connexion...' }}
        </span>
      </div>

      <!-- ── Position courante ─────────────────────────────── -->
      <div *ngIf="latest; else waiting" class="coords-block">
        <div class="coord-row">
          <span class="label">Latitude</span>
          <span class="value">{{ latest.latitude  | number:'1.5-5' }}°</span>
        </div>
        <div class="coord-row">
          <span class="label">Longitude</span>
          <span class="value">{{ latest.longitude | number:'1.5-5' }}°</span>
        </div>
        <div class="coord-row">
          <span class="label">Dernière maj</span>
          <span class="value time">{{ latest.timestamp | date:'HH:mm:ss' }}</span>
        </div>
        <div class="coord-row">
          <span class="label">Mises à jour</span>
          <span class="value">{{ updateCount }}</span>
        </div>
      </div>

      <ng-template #waiting>
        <div class="waiting">
          <div class="spinner"></div>
          <p>En attente de la position du livreur…</p>
        </div>
      </ng-template>

      <!-- ── Historique des 5 derniers points ───────────────── -->
      <div *ngIf="history.length > 1" class="history">
        <p class="history-title">Historique des positions</p>
        <ul>
          <li *ngFor="let p of history.slice().reverse().slice(1, 6)">
            [{{ p.latitude | number:'1.4-4' }},
             {{ p.longitude | number:'1.4-4' }}]
            — {{ p.timestamp | date:'HH:mm:ss' }}
          </li>
        </ul>
      </div>

      <!-- ── Lien Maps externe ─────────────────────────────── -->
      <a *ngIf="latest" class="maps-link"
         [href]="mapsUrl" target="_blank" rel="noopener">
        Voir sur OpenStreetMap ↗
      </a>
    </div>
  `,
  styles: [`
    .tracking-card {
      background: #1e1e2e;
      border: 1px solid #313244;
      border-radius: 12px;
      padding: 1.25rem 1.5rem;
      color: #cdd6f4;
      font-family: 'Inter', sans-serif;
      max-width: 420px;
    }

    .tracking-header {
      display: flex;
      align-items: center;
      gap: .6rem;
      margin-bottom: 1rem;
    }
    .tracking-header h3 { margin: 0; font-size: 1rem; font-weight: 600; }

    .dot {
      width: 10px; height: 10px;
      border-radius: 50%;
      background: #6c7086;
      flex-shrink: 0;
    }
    .dot--live {
      background: #a6e3a1;
      box-shadow: 0 0 6px #a6e3a1;
      animation: pulse 1.5s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50%       { opacity: .4; }
    }

    .badge {
      margin-left: auto;
      padding: .2rem .6rem;
      border-radius: 999px;
      font-size: .7rem;
      font-weight: 700;
      letter-spacing: .05em;
      background: #313244;
      color: #6c7086;
    }
    .badge--live { background: #a6e3a1; color: #1e1e2e; }

    .coords-block { display: flex; flex-direction: column; gap: .5rem; }
    .coord-row {
      display: flex;
      justify-content: space-between;
      padding: .45rem .75rem;
      background: #181825;
      border-radius: 8px;
    }
    .label { color: #6c7086; font-size: .85rem; }
    .value { font-weight: 600; font-size: .9rem; font-variant-numeric: tabular-nums; }
    .value.time { color: #89b4fa; }

    .waiting {
      display: flex;
      align-items: center;
      gap: .75rem;
      color: #6c7086;
      padding: 1rem 0;
    }
    .spinner {
      width: 20px; height: 20px;
      border: 2px solid #313244;
      border-top-color: #89b4fa;
      border-radius: 50%;
      animation: spin .8s linear infinite;
      flex-shrink: 0;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .history {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid #313244;
    }
    .history-title { margin: 0 0 .5rem; font-size: .8rem; color: #6c7086; }
    ul { margin: 0; padding-left: 1rem; }
    li { font-size: .78rem; color: #7f849c; line-height: 1.8; }

    .maps-link {
      display: inline-block;
      margin-top: 1rem;
      font-size: .8rem;
      color: #89b4fa;
      text-decoration: none;
    }
    .maps-link:hover { text-decoration: underline; }
  `],
})
export class DeliveryTrackingComponent implements OnInit, OnDestroy {

  /** ID de la livraison à suivre — passé par le composant parent */
  @Input({ required: true }) deliveryId!: number;

  /**
   * Si true, ce composant est aussi en mode LIVREUR :
   * il démarre LivreurGpsService pour simuler l'envoi de position.
   * Utilisé uniquement pour tester sans app mobile.
   */
  @Input() simulateLivreur = false;
  @Input() livreurId: number | null = null;

  latest:      TrackingPoint | null = null;
  history:     TrackingPoint[]      = [];
  isConnected  = false;
  updateCount  = 0;

  get mapsUrl(): string | null {
    if (!this.latest) return null;
    const { latitude: lat, longitude: lng } = this.latest;
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
  }

  private stompClient: Client | null = null;

  constructor(
    private authService:     AuthService,
    private livreurGps:      LivreurGpsService,
    private cdr:             ChangeDetectorRef,
    private ngZone:          NgZone,
  ) {}

  ngOnInit(): void {
    this._connectAndSubscribe();

    // Mode démo : démarre aussi la simulation livreur dans le même navigateur
    if (this.simulateLivreur && this.livreurId !== null) {
      setTimeout(() => this.livreurGps.start(this.livreurId!), 500);
    }
  }

  ngOnDestroy(): void {
    this.stompClient?.deactivate();
    if (this.simulateLivreur) this.livreurGps.stop();
  }

  // ── Connexion STOMP et abonnement au topic de tracking ───────────────────

  private _connectAndSubscribe(): void {
    const token = this.authService.getToken();
    if (!token) { console.warn('⚠️ DeliveryTracking: pas de token'); return; }

    this.stompClient = new Client({
      brokerURL:         `${environment.wsBaseUrl}?token=${token}`,
      reconnectDelay:    2_000,
      heartbeatIncoming: 0,
      heartbeatOutgoing: 0,

      onConnect: () => {
        this.ngZone.run(() => {
          this.isConnected = true;
          this.cdr.markForCheck();
        });
        console.log(`👁 Tracking: abonné à /topic/tracking/${this.deliveryId}`);

        // ── Abonnement au topic de tracking ─────────────────────────────
        this.stompClient!.subscribe(
          `/topic/tracking/${this.deliveryId}`,
          (msg: IMessage) => this._onPositionReceived(msg),
        );
      },

      onDisconnect: () => {
        this.ngZone.run(() => {
          this.isConnected = false;
          this.cdr.markForCheck();
        });
      },

      onStompError: (f) =>
        console.error('❌ DeliveryTracking STOMP error:', f.headers['message']),
    });

    this.stompClient.activate();
  }

  // ── Traitement d'un point GPS reçu ──────────────────────────────────────

  private _onPositionReceived(msg: IMessage): void {
    const point: TrackingPoint = JSON.parse(msg.body);

    this.ngZone.run(() => {
      this.latest = point;
      this.history = [...this.history, point].slice(-50); // garder 50 derniers points
      this.updateCount++;
      this.cdr.markForCheck();

      console.log(
        `📍 Position reçue delivery #${point.deliveryId}` +
        ` — [${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}]`
      );
    });
  }
}
