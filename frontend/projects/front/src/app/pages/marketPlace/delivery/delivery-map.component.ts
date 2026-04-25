import {
  Component, Input, Output, EventEmitter, OnInit, OnDestroy,
  ChangeDetectionStrategy, ChangeDetectorRef, NgZone,
  inject, PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { HttpClient }                      from '@angular/common/http';
import { GoogleMapsModule }                from '@angular/google-maps';
import { Client, IMessage }                from '@stomp/stompjs';
import {
  Observable, of, Subject, Subscription, asyncScheduler,
} from 'rxjs';
import { catchError, map, shareReplay, throttleTime } from 'rxjs/operators';

import { AuthService }  from '../../../auth/services/auth.service';
import { environment }  from '../../../../environments/environment';

// ── Types ────────────────────────────────────────────────────────────────────

interface TrackingPoint {
  livreurId:      number;
  deliveryId:     number;
  latitude:       number;
  longitude:      number;
  timestamp:      string;
  deliveryStatus?: 'ASSIGNED' | 'PENDING' | 'ON_THE_WAY_TO_VENDOR' | 'ARRIVED_AT_VENDOR' | 'PICKED_UP' | 'ON_THE_WAY_TO_CLIENT' | 'DELIVERED' | 'FAILED' | 'CANCELLED';
}

// ── SVG markers (data-URI, no asset dependency) ───────────────────────────────

const RED_PIN_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="44" viewBox="0 0 32 44">
    <path fill="#e53935" stroke="#b71c1c" stroke-width="1.5"
      d="M16 2C9.4 2 4 7.4 4 14c0 9 12 28 12 28s12-19 12-28c0-6.6-5.4-12-12-12z"/>
    <circle cx="16" cy="14" r="5" fill="white"/>
  </svg>`;

const BLUE_PIN_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="44" viewBox="0 0 32 44">
    <path fill="#1e88e5" stroke="#0d47a1" stroke-width="1.5"
      d="M16 2C9.4 2 4 7.4 4 14c0 9 12 28 12 28s12-19 12-28c0-6.6-5.4-12-12-12z"/>
    <circle cx="16" cy="14" r="5" fill="white"/>
  </svg>`;

function svgToDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg.trim());
}

// ─────────────────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-delivery-map',
  standalone: true,
  imports: [CommonModule, GoogleMapsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `

    <!-- ── API load error ───────────────────────────────────────────────────── -->
    <div *ngIf="apiLoadError" class="map-error">
      <span>⚠️</span>
      <div>
        <strong>Google Maps non disponible.</strong>
        <p>Remplace <code>YOUR_GOOGLE_MAPS_API_KEY</code> dans
           <code>environment.ts</code> par ta vraie clé, puis
           relance <code>ng serve</code>.</p>
      </div>
    </div>

    <!-- ── Main map shell ───────────────────────────────────────────────────── -->
    <div class="map-shell" *ngIf="!apiLoadError">

      <div class="map-status-bar">
        <span class="dot" [class.dot--live]="wsConnected"></span>
        <span>Livraison #{{ deliveryId }}</span>
        <span class="spacer"></span>
        <span class="eta" *ngIf="etaText">ETA {{ etaText }}</span>
        <span class="badge badge--warn" *ngIf="!wsConnected && reconnectAttempts > 0">
          Reconnexion… ({{ reconnectAttempts }})
        </span>
        <span class="badge" [class.badge--live]="wsConnected"
              *ngIf="wsConnected || reconnectAttempts === 0">
          {{ wsConnected ? 'EN DIRECT' : 'Connexion…' }}
        </span>
      </div>

      <google-map
        *ngIf="mapsApiLoaded | async"
        [height]="mapHeight"
        width="100%"
        [center]="mapCenter"
        [zoom]="mapZoom"
        [options]="mapOptions">

        <map-marker
          [position]="clientPosition"
          [options]="clientMarkerOptions"
          [title]="'Client — ' + clientName">
        </map-marker>

        <map-marker
          *ngIf="livreurPosition"
          [position]="livreurPosition"
          [options]="livreurMarkerOptions"
          title="Livreur">
        </map-marker>

        <map-directions-renderer
          *ngIf="directionsResult"
          [directions]="directionsResult"
          [options]="routeRendererOptions">
        </map-directions-renderer>

      </google-map>

      <div *ngIf="!(mapsApiLoaded | async)" class="map-skeleton">
        <div class="skeleton-spinner"></div>
        <p>Chargement de la carte…</p>
      </div>

      <div class="map-info-panel">

        <div class="info-row" *ngIf="livreurPosition">
          <span class="info-icon" style="color:#1e88e5">⬤</span>
          <span class="info-label">Livreur</span>
          <span class="info-val tabular">
            {{ livreurPosition.lat | number:'1.4-4' }}°,
            {{ livreurPosition.lng | number:'1.4-4' }}°
          </span>
        </div>

        <div class="info-row">
          <span class="info-icon" style="color:#e53935">⬤</span>
          <span class="info-label">Client — {{ clientName }}</span>
          <span class="info-val tabular">
            {{ clientPosition.lat | number:'1.4-4' }}°,
            {{ clientPosition.lng | number:'1.4-4' }}°
          </span>
        </div>

        <div class="info-row" *ngIf="distanceText">
          <span class="info-icon">📏</span>
          <span class="info-label">Distance restante</span>
          <span class="info-val">{{ distanceText }}</span>
        </div>

        <div class="info-row" *ngIf="etaText">
          <span class="info-icon">⏱️</span>
          <span class="info-label">Temps estimé</span>
          <span class="info-val">{{ etaText }}</span>
        </div>

        <div class="info-row" *ngIf="updateCount > 0">
          <span class="info-icon">🔄</span>
          <span class="info-label">Positions reçues</span>
          <span class="info-val">{{ updateCount }}</span>
        </div>

        <div class="info-row" *ngIf="isAnimating">
          <span class="info-icon">🎞️</span>
          <span class="info-label">Animation</span>
          <span class="info-val" style="color:#a6e3a1">en cours</span>
        </div>

      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .map-error {
      display: flex; gap: 1rem; align-items: flex-start;
      background: #2d1b1b; border: 1px solid #7f1d1d;
      border-radius: 12px; padding: 1.25rem 1.5rem;
      color: #fca5a5; font-size: .9rem;
    }
    .map-error span:first-child { font-size: 1.5rem; }
    .map-error strong { display: block; margin-bottom: .25rem; }
    .map-error p { margin: 0; opacity: .8; }
    .map-error code {
      background: rgba(255,255,255,.1); padding: .1rem .35rem;
      border-radius: 4px; font-size: .82rem;
    }

    .map-shell {
      border-radius: 12px; overflow: hidden;
      border: 1px solid #313244; background: #1e1e2e;
    }

    .map-status-bar {
      display: flex; align-items: center; gap: .6rem;
      padding: .65rem 1rem; background: #181825;
      font-size: .85rem; color: #cdd6f4;
      border-bottom: 1px solid #313244;
    }
    .spacer { flex: 1; }

    .dot {
      width: 9px; height: 9px; border-radius: 50%;
      background: #45475a; flex-shrink: 0;
    }
    .dot--live {
      background: #a6e3a1; box-shadow: 0 0 5px #a6e3a1;
      animation: blink 1.6s infinite;
    }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }

    .eta {
      background: #313244; padding: .2rem .6rem;
      border-radius: 999px; font-size: .75rem; font-weight: 600; color: #f9e2af;
    }

    .badge {
      padding: .2rem .55rem; border-radius: 999px;
      font-size: .7rem; font-weight: 700; letter-spacing: .05em;
      background: #313244; color: #6c7086;
    }
    .badge--live { background: #a6e3a1; color: #1e1e2e; }
    .badge--warn { background: #f9e2af; color: #1e1e2e; animation: blink 1s infinite; }

    .map-skeleton {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; height: 400px; color: #6c7086; gap: 1rem;
    }
    .skeleton-spinner {
      width: 36px; height: 36px; border: 3px solid #313244;
      border-top-color: #89b4fa; border-radius: 50%;
      animation: spin .8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .map-info-panel {
      padding: .75rem 1rem; display: flex; flex-direction: column; gap: .4rem;
    }
    .info-row {
      display: flex; align-items: center; gap: .5rem;
      font-size: .82rem; color: #cdd6f4;
    }
    .info-icon { font-size: .7rem; width: 1.2rem; text-align: center; }
    .info-label { color: #6c7086; flex: 1; }
    .info-val { font-weight: 600; }
    .info-val.tabular { font-variant-numeric: tabular-nums; }
  `],
})
export class DeliveryMapComponent implements OnInit, OnDestroy {

  // ── Inputs ────────────────────────────────────────────────────────────────

  @Input({ required: true }) deliveryId!: number;
  @Input({ required: true }) clientLat!: number;
  @Input({ required: true }) clientLng!: number;
  @Input() livreurLat: number | null = null;
  @Input() livreurLng: number | null = null;
  @Input() clientName  = 'Client';
  @Input() mapHeight: string | number = '420px';

  /** Minimum displacement (metres) before re-querying Directions API. */
  @Input() routeThresholdM = 50;

  /** Minimum bearing change (degrees) before re-querying Directions API. */
  @Input() headingThresholdDeg = 30;

  /** Emits whenever the delivery status changes (received via WebSocket). */
  @Output() statusChange = new EventEmitter<string>();

  // ── Map ───────────────────────────────────────────────────────────────────

  mapsApiLoaded!: Observable<boolean>;
  apiLoadError   = false;

  mapZoom   = 13;
  mapCenter!: google.maps.LatLngLiteral;

  mapOptions: google.maps.MapOptions = {
    mapTypeId:         'roadmap',
    disableDefaultUI:  false,
    zoomControl:       true,
    streetViewControl: false,
    fullscreenControl: true,
    styles: [{ featureType: 'all', stylers: [{ saturation: -20 }] }],
  };

  // ── Markers ───────────────────────────────────────────────────────────────

  clientPosition!: google.maps.LatLngLiteral;

  clientMarkerOptions: google.maps.MarkerOptions = {
    icon: { url: svgToDataUrl(RED_PIN_SVG), scaledSize: new google.maps.Size(32, 44) },
    zIndex: 10,
  };

  livreurPosition: google.maps.LatLngLiteral | null = null;

  livreurMarkerOptions: google.maps.MarkerOptions = {
    icon: { url: svgToDataUrl(BLUE_PIN_SVG), scaledSize: new google.maps.Size(32, 44) },
    zIndex: 20,
    animation: google.maps.Animation.DROP,
  };

  // ── Directions ────────────────────────────────────────────────────────────

  directionsResult: google.maps.DirectionsResult | null = null;

  routeRendererOptions: google.maps.DirectionsRendererOptions = {
    suppressMarkers: true,
    polylineOptions: {
      strokeColor:   '#1e88e5',
      strokeWeight:  4,
      strokeOpacity: .75,
    },
  };

  private directionsService: google.maps.DirectionsService | null = null;

  // ── Live stats ────────────────────────────────────────────────────────────

  wsConnected       = false;
  reconnectAttempts = 0;
  updateCount       = 0;
  isAnimating       = false;

  distanceText: string | null = null;
  etaText:      string | null = null;

  private distanceKm: number | null = null;

  // ── Animation ─────────────────────────────────────────────────────────────

  private _animFrameId: number | null = null;
  private readonly ANIM_DURATION_MS   = 3_500;

  // ── Route optimisation ────────────────────────────────────────────────────

  private _lastRouteCalcPos: google.maps.LatLngLiteral | null = null;

  // Bearing (0–360°) at the last Directions API call — used to detect turns.
  private _lastRouteBearing: number | null = null;

  // ── Position stream ───────────────────────────────────────────────────────

  private _positionSubject = new Subject<TrackingPoint>();
  private _subs            = new Subscription();

  // Timestamp (ms since epoch) of the last accepted position.
  // Positions older than this are silently discarded.
  private _lastAcceptedTs  = 0;

  // ── WebSocket ─────────────────────────────────────────────────────────────

  private stompClient: Client | null = null;

  // ── DI ────────────────────────────────────────────────────────────────────

  private readonly platformId = inject(PLATFORM_ID);

  constructor(
    private readonly http:        HttpClient,
    private readonly authService: AuthService,
    private readonly cdr:         ChangeDetectorRef,
    private readonly ngZone:      NgZone,
  ) {}

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this.clientPosition = { lat: this.clientLat, lng: this.clientLng };
    this.mapCenter      = { lat: this.clientLat, lng: this.clientLng };

    console.log('[DeliveryMap] livreurLat=', this.livreurLat, 'livreurLng=', this.livreurLng);
    if (this.livreurLat != null && this.livreurLng != null) {
      this.livreurPosition = { lat: this.livreurLat, lng: this.livreurLng };
      this._recentreMap(this.livreurPosition);
      console.log('[DeliveryMap] initial livreurPosition set:', this.livreurPosition);
    } else {
      console.warn('[DeliveryMap] livreurLat/Lng are null — driver marker will not show until WebSocket update');
    }

    /*
     * Throttle the position stream so that a burst of messages after a
     * WebSocket reconnect does not flood the animation pipeline.
     *
     * { leading: true }  — first message of a burst is processed immediately.
     * { trailing: true } — last message of a burst is always processed, so
     *                      the final known position is never silently dropped.
     *
     * 500 ms window is much shorter than the 2 s simulation interval, so
     * normal operation is completely unaffected.
     */
    this._subs.add(
      this._positionSubject
        .pipe(throttleTime(500, asyncScheduler, { leading: true, trailing: true }))
        .subscribe(point => this._processPosition(point)),
    );

    this._loadMapsApi();

    if (isPlatformBrowser(this.platformId)) {
      this._connectWebSocket();
    }
  }

  ngOnDestroy(): void {
    if (this._animFrameId !== null) cancelAnimationFrame(this._animFrameId);
    this._positionSubject.complete();
    this._subs.unsubscribe();
    this.stompClient?.deactivate();
  }

  // ── Maps API loading ──────────────────────────────────────────────────────

  private _loadMapsApi(): void {
    const key = environment.googleMapsApiKey;

    if (!key || key === 'YOUR_GOOGLE_MAPS_API_KEY') {
      console.warn('⚠️ Google Maps désactivé — clé API manquante dans environment.ts');
      this.apiLoadError = true;
      this.cdr.markForCheck();
      return;
    }

    // Maps loaded synchronously via index.html — skip JSONP to avoid callback conflict.
    if (typeof google !== 'undefined' && google.maps) {
      this.mapsApiLoaded = of(true);
      this.directionsService = new google.maps.DirectionsService();
      this.cdr.markForCheck();
      return;
    }

    // Fallback: load via JSONP (e.g. index.html script removed).
    const url = `https://maps.googleapis.com/maps/api/js` +
                `?key=${key}&libraries=places&language=fr`;

    this.mapsApiLoaded = this.http
      .jsonp(url, 'callback')
      .pipe(
        map((): boolean => true),
        catchError(err => {
          console.error('❌ Échec chargement Google Maps:', err);
          this.ngZone.run(() => {
            this.apiLoadError = true;
            this.cdr.markForCheck();
          });
          return of(false);
        }),
        shareReplay(1),
      );

    this._subs.add(
      this.mapsApiLoaded.subscribe(loaded => {
        if (loaded) {
          this.ngZone.run(() => {
            this.directionsService = new google.maps.DirectionsService();
            this.cdr.markForCheck();
          });
        }
      }),
    );
  }

  // ── WebSocket ─────────────────────────────────────────────────────────────

  private _connectWebSocket(): void {
    const token = this.authService.getToken();
    if (!token) {
      console.warn('⚠️ DeliveryMapComponent: pas de token JWT');
      return;
    }

    this.stompClient = new Client({
      brokerURL:         `${environment.wsBaseUrl}?token=${token}`,
      reconnectDelay:    5_000,
      heartbeatIncoming: 0,
      heartbeatOutgoing: 0,

      onConnect: () => {
        this.ngZone.run(() => {
          this.wsConnected       = true;
          this.reconnectAttempts = 0;
          this.cdr.markForCheck();
        });

        /*
         * BEFORE: this.stompClient!.subscribe(...)
         *         Non-null assertion — suppresses the warning but hides the
         *         real issue if stompClient were unexpectedly null.
         *
         * AFTER:  Optional-chain — if stompClient is null, nothing happens
         *         and we log instead of crashing.
         */
        const sub = this.stompClient?.subscribe(
          `/topic/tracking/${this.deliveryId}`,
          (msg: IMessage) => this._onPositionReceived(msg),
        );
        if (!sub) console.error('❌ Failed to subscribe to tracking topic');

        console.log(`🗺️ DeliveryMap connecté → /topic/tracking/${this.deliveryId}`);
      },

      onDisconnect: () => {
        this.ngZone.run(() => {
          this.wsConnected = false;
          this.reconnectAttempts++;
          this.cdr.markForCheck();
        });
      },

      onStompError: frame => {
        this.ngZone.run(() => {
          this.wsConnected = false;
          this.reconnectAttempts++;
          this.cdr.markForCheck();
        });
        console.error('❌ DeliveryMap STOMP error:', frame.headers['message']);
      },

      onWebSocketError: event => {
        this.ngZone.run(() => {
          this.wsConnected = false;
          this.reconnectAttempts++;
          this.cdr.markForCheck();
        });
        console.error('❌ DeliveryMap WebSocket error:', event);
      },
    });

    this.stompClient.activate();
  }

  // ── WS message ingestion ──────────────────────────────────────────────────

  private _onPositionReceived(msg: IMessage): void {
    const point = JSON.parse(msg.body) as TrackingPoint;

    // Guard: null coords would crash the Google Maps Marker API
    if (point.latitude == null || point.longitude == null) {
      console.warn('⚠️ Position ignorée : coords nulles', point);
      return;
    }

    /*
     * Stale-message guard: WebSocket messages can arrive out of order after a
     * reconnect. Reject any position whose timestamp is not strictly newer
     * than the last accepted one to prevent backward marker jumps.
     */
    const ts = point.timestamp ? Date.parse(point.timestamp) : Date.now();
    if (ts <= this._lastAcceptedTs) {
      console.debug('⏭️ Position périmée ignorée', point);
      return;
    }
    this._lastAcceptedTs = ts;

    if (point.deliveryStatus) {
      this.statusChange.emit(point.deliveryStatus);
    }

    this._positionSubject.next(point);
  }

  // ── Position processing ───────────────────────────────────────────────────

  private _processPosition(point: TrackingPoint): void {
    const newPos: google.maps.LatLngLiteral = {
      lat: point.latitude,
      lng: point.longitude,
    };

    this.ngZone.run(() => {
      this.updateCount++;

      const from = this.livreurPosition ?? newPos;

      // Animate along the real road geometry when a route is available,
      // fall back to straight-line only before the first Directions result.
      const routePath = this._getDetailedRoutePath();
      const animPath  = routePath.length > 1
        ? this._getPathSegment(routePath, from, newPos)
        : [from, newPos];
      this._animateMarkerAlongPath(animPath, this.ANIM_DURATION_MS);

      this._recentreMap(newPos);

      if (this._shouldRecalculateRoute(newPos)) {
        this._lastRouteCalcPos  = newPos;
        this._lastRouteBearing  = this._bearing(from, newPos);
        this._calculateRoute(newPos, this.clientPosition);
      }

      this.cdr.markForCheck();
    });
  }

  // ── Directions API ────────────────────────────────────────────────────────

  private _calculateRoute(
    origin:      google.maps.LatLngLiteral,
    destination: google.maps.LatLngLiteral,
  ): void {
    if (!this.directionsService) return;

    this.directionsService.route(
      {
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
        avoidTolls: false,
        region:     'TN',
      },
      (result, status) => {
        if (status === google.maps.DirectionsStatus.OK && result) {
          this.ngZone.run(() => {
            this.directionsResult = result;
            const leg = result.routes[0]?.legs[0];
            if (leg) {
              this.distanceText = leg.distance?.text  ?? null;
              this.etaText      = leg.duration?.text  ?? null;
              this.distanceKm   = (leg.distance?.value ?? 0) / 1000;
            }
            this.cdr.markForCheck();
          });
        } else {
          console.warn('⚠️ Directions request failed:', status);
        }
      },
    );
  }

  // ── Route recalculation gate ──────────────────────────────────────────────

  /*
   * BEFORE: only checked displacement distance.
   *
   * AFTER:  also checks bearing change.
   *
   *   Why bearing? A delivery driver turning at a junction moves only a few
   *   metres but may need a completely different route. Checking bearing
   *   catches this case without lowering the distance threshold
   *   (which would increase Directions API quota usage on straight roads).
   *
   *   Threshold: routeThresholdM (default 50 m) and
   *              headingThresholdDeg (default 30°) — both configurable via @Input.
   */
  private _shouldRecalculateRoute(newPos: google.maps.LatLngLiteral): boolean {
    if (!this._lastRouteCalcPos) return true;  // always calculate first route

    // Distance check
    const distM = this._haversineMeters(this._lastRouteCalcPos, newPos);
    if (distM >= this.routeThresholdM) return true;

    // Bearing change check (only meaningful if driver has moved at all)
    if (distM > 5 && this._lastRouteBearing !== null) {
      const currentBearing = this._bearing(this._lastRouteCalcPos, newPos);
      const delta = Math.abs(currentBearing - this._lastRouteBearing);
      // Normalise to 0–180° (a 350° change is the same as a 10° change)
      const normalised = delta > 180 ? 360 - delta : delta;
      if (normalised >= this.headingThresholdDeg) return true;
    }

    return false;
  }

  // ── Map recentering ───────────────────────────────────────────────────────

  private _recentreMap(livreurPos: google.maps.LatLngLiteral): void {
    this.mapCenter = {
      lat: (livreurPos.lat + this.clientPosition.lat) / 2,
      lng: (livreurPos.lng + this.clientPosition.lng) / 2,
    };
    const km = this.distanceKm ?? this._roughDistanceKm(livreurPos, this.clientPosition);
    if      (km > 100) this.mapZoom = 9;
    else if (km > 50)  this.mapZoom = 10;
    else if (km > 10)  this.mapZoom = 12;
    else if (km > 2)   this.mapZoom = 14;
    else               this.mapZoom = 16;
  }

  // ── Road-path helpers ─────────────────────────────────────────────────────

  /** Returns every detailed path point from the current Directions result. */
  private _getDetailedRoutePath(): google.maps.LatLngLiteral[] {
    if (!this.directionsResult?.routes[0]) return [];
    const pts: google.maps.LatLngLiteral[] = [];
    for (const leg of this.directionsResult.routes[0].legs) {
      for (const step of leg.steps) {
        for (const p of step.path) {
          pts.push({ lat: p.lat(), lng: p.lng() });
        }
      }
    }
    return pts;
  }

  /**
   * Extracts the sub-path of `routePath` between the points closest to `from`
   * and `to`, so the marker animation follows actual road geometry.
   */
  private _getPathSegment(
    routePath: google.maps.LatLngLiteral[],
    from:      google.maps.LatLngLiteral,
    to:        google.maps.LatLngLiteral,
  ): google.maps.LatLngLiteral[] {
    const fromIdx = this._closestIdx(routePath, from);
    const toIdx   = this._closestIdx(routePath, to);

    const startIdx = Math.min(fromIdx, toIdx);
    const endIdx   = Math.max(fromIdx, toIdx);

    if (startIdx === endIdx) return [from, to];

    const segment: google.maps.LatLngLiteral[] = [from];
    for (let i = startIdx + 1; i < endIdx; i++) {
      segment.push(routePath[i]);
    }
    segment.push(to);
    return segment;
  }

  private _closestIdx(
    path:   google.maps.LatLngLiteral[],
    target: google.maps.LatLngLiteral,
  ): number {
    let minDist = Infinity;
    let minIdx  = 0;
    for (let i = 0; i < path.length; i++) {
      const d = this._haversineMeters(path[i], target);
      if (d < minDist) { minDist = d; minIdx = i; }
    }
    return minIdx;
  }

  // ── requestAnimationFrame marker animation ────────────────────────────────

  /**
   * Animates the driver marker along an array of road-path points over
   * `duration` ms using an easeInOutCubic curve and proportional arc-length
   * timing so the marker moves at constant apparent speed along the road.
   *
   * Runs outside NgZone to avoid 60 fps change detection; calls detectChanges()
   * per frame instead. Cancels any in-progress animation so chaining is smooth.
   */
  private _animateMarkerAlongPath(
    path:     google.maps.LatLngLiteral[],
    duration: number,
  ): void {
    if (this._animFrameId !== null) {
      cancelAnimationFrame(this._animFrameId);
      this._animFrameId = null;
    }

    if (path.length === 0) return;

    if (path.length === 1) {
      this.livreurPosition = path[0];
      this.isAnimating = false;
      this.cdr.detectChanges();
      return;
    }

    // Pre-compute cumulative arc-lengths for proportional timing.
    const cumDists: number[] = [0];
    for (let i = 1; i < path.length; i++) {
      cumDists.push(cumDists[i - 1] + this._haversineMeters(path[i - 1], path[i]));
    }
    const totalDist = cumDists[cumDists.length - 1];

    const startTime  = performance.now();
    this.isAnimating = true;

    this.ngZone.runOutsideAngular(() => {
      const step = (now: number): void => {
        const t     = Math.min((now - startTime) / duration, 1);
        const eased = this._easeInOutCubic(t);

        if (t >= 1 || totalDist === 0) {
          this.livreurPosition = path[path.length - 1];
          this.isAnimating     = false;
          this._animFrameId    = null;
          this.cdr.detectChanges();
          return;
        }

        const targetDist = eased * totalDist;

        // Binary-search for the road segment containing targetDist.
        let lo = 0;
        let hi = cumDists.length - 2;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (cumDists[mid + 1] < targetDist) lo = mid + 1;
          else hi = mid;
        }

        const segLen = cumDists[lo + 1] - cumDists[lo];
        const segT   = segLen > 0 ? (targetDist - cumDists[lo]) / segLen : 0;

        this.livreurPosition = {
          lat: path[lo].lat + (path[lo + 1].lat - path[lo].lat) * segT,
          lng: path[lo].lng + (path[lo + 1].lng - path[lo].lng) * segT,
        };
        this.cdr.detectChanges();

        this._animFrameId = requestAnimationFrame(step);
      };

      this._animFrameId = requestAnimationFrame(step);
    });
  }

  private _easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // ── Geometry helpers ──────────────────────────────────────────────────────

  private _haversineMeters(
    a: google.maps.LatLngLiteral,
    b: google.maps.LatLngLiteral,
  ): number {
    const R    = 6_371_000;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const s    = Math.sin(dLat / 2) ** 2
               + Math.cos(a.lat * Math.PI / 180)
               * Math.cos(b.lat * Math.PI / 180)
               * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }

  /*
   * Forward bearing from a → b in degrees [0, 360).
   * Used to detect significant heading changes (e.g. a turn at a junction)
   * that warrant re-querying the Directions API even when displacement is small.
   */
  private _bearing(
    a: google.maps.LatLngLiteral,
    b: google.maps.LatLngLiteral,
  ): number {
    const lat1 = a.lat * Math.PI / 180;
    const lat2 = b.lat * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const y    = Math.sin(dLng) * Math.cos(lat2);
    const x    = Math.cos(lat1) * Math.sin(lat2)
               - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  private _roughDistanceKm(
    a: google.maps.LatLngLiteral,
    b: google.maps.LatLngLiteral,
  ): number {
    const dLat = (a.lat - b.lat) * 111;
    const dLng = (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180);
    return Math.sqrt(dLat ** 2 + dLng ** 2);
  }
}
