import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Client } from '@stomp/stompjs';
import { AuthService } from '../../../auth/services/auth.service';
import { environment } from '../../../../environments/environment';

export interface GpsCoords {
  latitude:  number;
  longitude: number;
}

// ── Simulation : trajectoire de 20 points Ariana → Tunis centre ─────────────
// Chaque step ≈ 300 m — le livreur "avance" à ~30 km/h en simulé
const ROUTE_SIMULATION: GpsCoords[] = [
  { latitude: 36.8920, longitude: 10.1940 }, // Ariana départ
  { latitude: 36.8880, longitude: 10.1920 },
  { latitude: 36.8840, longitude: 10.1900 },
  { latitude: 36.8800, longitude: 10.1880 },
  { latitude: 36.8760, longitude: 10.1860 },
  { latitude: 36.8720, longitude: 10.1840 },
  { latitude: 36.8685, longitude: 10.1820 },
  { latitude: 36.8650, longitude: 10.1800 },
  { latitude: 36.8615, longitude: 10.1790 },
  { latitude: 36.8580, longitude: 10.1780 },
  { latitude: 36.8555, longitude: 10.1770 },
  { latitude: 36.8530, longitude: 10.1760 },
  { latitude: 36.8510, longitude: 10.1750 },
  { latitude: 36.8490, longitude: 10.1745 },
  { latitude: 36.8465, longitude: 10.1740 },
  { latitude: 36.8440, longitude: 10.1735 },
  { latitude: 36.8420, longitude: 10.1730 },
  { latitude: 36.8400, longitude: 10.1725 },
  { latitude: 36.8382, longitude: 10.1720 },
  { latitude: 36.8190, longitude: 10.1658 }, // Tunis centre — arrivée
];

/**
 * Service utilisé côté LIVREUR (RECYCLE_PARTNER).
 *
 * Rôle :
 *  - Ouvre une connexion STOMP dédiée à l'envoi de position
 *  - Démarre un setInterval qui envoie les coordonnées toutes les INTERVAL_MS
 *  - En production : remplacer ROUTE_SIMULATION par navigator.geolocation
 *  - Expose currentPosition$ pour afficher la position courante dans le UI
 */
@Injectable({ providedIn: 'root' })
export class LivreurGpsService implements OnDestroy {

  private readonly WS_URL      = environment.wsBaseUrl;
  private readonly INTERVAL_MS = 5_000; // toutes les 5 secondes

  private stompClient: Client | null = null;
  private intervalId:  ReturnType<typeof setInterval> | null = null;
  private routeIndex   = 0;
  private _livreurId:  number | null = null;
  private _running     = false;

  readonly currentPosition$ = new BehaviorSubject<GpsCoords | null>(null);

  constructor(
    private authService: AuthService,
    private ngZone: NgZone,
  ) {}

  get isRunning(): boolean { return this._running; }

  // ── Démarrage ────────────────────────────────────────────────────────────

  /**
   * Connecte le livreur et démarre l'envoi automatique.
   * @param livreurId  ID du User (RECYCLE_PARTNER) dans la BDD
   * @param useRealGps Si true, utilise navigator.geolocation au lieu de la simulation
   */
  start(livreurId: number, useRealGps = false): void {
    if (this._running) return;

    const token = this.authService.getToken();
    if (!token) { console.warn('⚠️ LivreurGpsService: pas de token'); return; }

    this._livreurId = livreurId;
    this._running   = true;
    this.routeIndex = 0;

    this.stompClient = new Client({
      brokerURL:         `${this.WS_URL}?token=${token}`,
      reconnectDelay:    2_000,
      heartbeatIncoming: 0,
      heartbeatOutgoing: 0,

      onConnect: () => {
        console.log(`📍 LivreurGPS connecté pour livreur #${livreurId}`);
        this._startSending(livreurId, useRealGps);
      },

      onDisconnect: () => {
        console.log('📍 LivreurGPS déconnecté');
        this._stopSending();
        this._running = false;
      },

      onStompError: (f) => console.error('❌ LivreurGPS STOMP error:', f.headers['message']),
    });

    this.stompClient.activate();
  }

  // ── Arrêt ────────────────────────────────────────────────────────────────

  stop(): void {
    this._stopSending();
    this.stompClient?.deactivate();
    this.stompClient = null;
    this._running    = false;
    this._livreurId  = null;
    console.log('📍 LivreurGPS arrêté');
  }

  // ── Observable position courante ────────────────────────────────────────

  getPosition(): Observable<GpsCoords | null> {
    return this.currentPosition$.asObservable();
  }

  // ── Logique d'envoi ──────────────────────────────────────────────────────

  private _startSending(livreurId: number, useRealGps: boolean): void {
    this._stopSending(); // sécurité

    if (useRealGps) {
      this._startRealGps(livreurId);
    } else {
      this._startSimulation(livreurId);
    }
  }

  /** Simulation : parcourt ROUTE_SIMULATION point par point */
  private _startSimulation(livreurId: number): void {
    this.intervalId = setInterval(() => {
      const coords = ROUTE_SIMULATION[this.routeIndex];

      this._sendPosition(livreurId, coords);

      // Avance sur la route, boucle à l'arrivée
      this.routeIndex = (this.routeIndex + 1) % ROUTE_SIMULATION.length;

      if (this.routeIndex === 0) {
        console.log('🔄 Simulation : retour au départ');
      }
    }, this.INTERVAL_MS);
  }

  /** GPS réel : utilise l'API navigateur (pour production / mobile) */
  private _startRealGps(livreurId: number): void {
    if (!navigator.geolocation) {
      console.warn('⚠️ geolocation non supportée — bascule sur simulation');
      this._startSimulation(livreurId);
      return;
    }

    this.intervalId = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (pos) => this._sendPosition(livreurId, {
          latitude:  pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
        (err) => console.warn('⚠️ GPS error:', err.message),
        { enableHighAccuracy: true, timeout: 4_000 }
      );
    }, this.INTERVAL_MS);
  }

  /** Envoie les coordonnées via STOMP vers /app/position/{livreurId} */
  private _sendPosition(livreurId: number, coords: GpsCoords): void {
    if (!this.stompClient?.connected) return;

    this.stompClient.publish({
      destination: `/app/position/${livreurId}`,
      body: JSON.stringify({
        latitude:  coords.latitude,
        longitude: coords.longitude,
      }),
    });

    this.ngZone.run(() => this.currentPosition$.next(coords));

    console.log(`📤 Position envoyée : [${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}]`);
  }

  private _stopSending(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  ngOnDestroy(): void { this.stop(); }
}
