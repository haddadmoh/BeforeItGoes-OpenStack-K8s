import {
  Component, OnInit, OnDestroy, AfterViewInit,
  ChangeDetectorRef, NgZone, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule }              from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule }           from '@angular/material/button';
import { MatIconModule }             from '@angular/material/icon';
import { MatProgressSpinnerModule }  from '@angular/material/progress-spinner';
import { catchError }                from 'rxjs/operators';
import { of }                        from 'rxjs';
import { environment }               from '../../../../../environments/environment';

export interface LocationResult {
  lat:      number;
  lng:      number;
  address?: string;
}

// Shorthand for the google.maps namespace resolved at runtime via window.
// Using (window as any)['google'] everywhere avoids depending on a global
// that may not exist at module-load time (Maps API loaded lazily via JSONP).
function gMaps(): typeof google.maps {
  return (window as any)['google'].maps as typeof google.maps;
}

@Component({
  selector:    'app-location-picker-dialog',
  standalone:  true,
  imports: [
    CommonModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './location-picker-dialog.component.html',
  styleUrls:   ['./location-picker-dialog.component.scss'],
})
export class LocationPickerDialogComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('mapEl', { static: false }) mapEl!: ElementRef<HTMLDivElement>;

  isLoading    = true;
  apiLoadError = false;
  geolocating  = false;

  selectedLat: number | null = null;
  selectedLng: number | null = null;
  selectedAddress = '';

  // Kept nullable so the rest of the class can guard lazily-init state.
  private map:    google.maps.Map    | null = null;
  private marker: google.maps.Marker | null = null;

  private readonly DEFAULT_LAT = 36.8190;
  private readonly DEFAULT_LNG = 10.1658;

  constructor(
    private http:      HttpClient,
    private cdr:       ChangeDetectorRef,
    private ngZone:    NgZone,
    public  dialogRef: MatDialogRef<LocationPickerDialogComponent>,
  ) {}

  ngOnInit(): void      { this.loadMapsApi(); }
  ngAfterViewInit(): void {}
  ngOnDestroy(): void   { this.map = null; this.marker = null; }

  // ── API loading ─────────────────────────────────────────────────────────────

  private loadMapsApi(): void {
    const key = environment.googleMapsApiKey;

    if (!key || key === 'YOUR_GOOGLE_MAPS_API_KEY') {
      this.apiLoadError = true;
      this.isLoading    = false;
      this.cdr.detectChanges();
      return;
    }

    // Already loaded by another component (e.g. delivery-map) — skip the script.
    if ((window as any)['google']?.maps) {
      this.isLoading = false;
      this.cdr.detectChanges();
      setTimeout(() => this.initMap(), 50);
      return;
    }

    const url =
      `https://maps.googleapis.com/maps/api/js` +
      `?key=${key}&libraries=places&language=fr&region=TN`;

    this.http
      .jsonp(url, 'callback')
      .pipe(
        catchError(err => {
          console.error('Google Maps load error:', err);
          this.ngZone.run(() => {
            this.apiLoadError = true;
            this.isLoading    = false;
            this.cdr.detectChanges();
          });
          return of(null);
        }),
      )
      .subscribe(() => {
        this.ngZone.run(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
          setTimeout(() => this.initMap(), 50);
        });
      });
  }

  // ── Map initialisation ──────────────────────────────────────────────────────

  /**
   * Best practice: assign the new Map instance to a LOCAL const first so
   * TypeScript narrows it to non-null for the addListener call.
   * Then store it in this.map for later use by other methods.
   *
   * Doing `this.map = new Map(...); this.map.addListener(...)` keeps
   * this.map typed as `Map | null` and triggers TS2531 because the
   * compiler cannot track property-level narrowing across statements.
   */
  private initMap(): void {
    if (!this.mapEl?.nativeElement || !(window as any)['google']?.maps) return;

    // ✅ local const → TypeScript narrows to non-null immediately
    const map = new (gMaps().Map)(this.mapEl.nativeElement, {
      center:    { lat: this.DEFAULT_LAT, lng: this.DEFAULT_LNG },
      zoom:      13,
      mapTypeId: 'roadmap',
      styles: [
        { featureType: 'all',   elementType: 'geometry',        stylers: [{ color: '#1e1e2e' }] },
        { featureType: 'water', elementType: 'geometry',        stylers: [{ color: '#11111b' }] },
        { featureType: 'road',  elementType: 'geometry',        stylers: [{ color: '#313244' }] },
        { featureType: 'road',  elementType: 'labels.text.fill',stylers: [{ color: '#cdd6f4' }] },
        { featureType: 'poi',   elementType: 'labels',          stylers: [{ visibility: 'off' }] },
      ],
    } as google.maps.MapOptions);

    // ✅ Store BEFORE registering the listener so this.map is usable elsewhere.
    this.map = map;

    // ✅ Use the local const — compiler knows it is non-null here.
    // ✅ Proper type: google.maps.MapMouseEvent instead of `any`.
    map.addListener('click', (e: google.maps.MapMouseEvent) => {
      // Extract latLng to a local variable so TypeScript narrows to non-null
      // inside the if-block (e.latLng is LatLng | null per the Maps SDK types).
      const latLng = e.latLng;
      if (latLng) {
        this.ngZone.run(() => this.setLocation(latLng.lat(), latLng.lng()));
      }
    });
  }

  // ── Location handling ───────────────────────────────────────────────────────

  private setLocation(lat: number, lng: number): void {
    this.selectedLat = lat;
    this.selectedLng = lng;

    const g = gMaps();

    if (this.marker) {
      this.marker.setPosition({ lat, lng });
    } else {
      this.marker = new g.Marker({
        position:  { lat, lng },
        map:       this.map,          // null-safe: Marker accepts Map | null
        title:     'Adresse de livraison',
        animation: g.Animation.DROP,
        icon: {
          path:         g.SymbolPath.CIRCLE,
          scale:        10,
          fillColor:    '#a6e3a1',
          fillOpacity:  1,
          strokeColor:  '#1e1e2e',
          strokeWeight: 2,
        },
      });
    }

    // Reverse-geocode to show a human-readable address label.
    const geocoder = new g.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      this.ngZone.run(() => {
        this.selectedAddress =
          status === 'OK' && results?.[0]
            ? results[0].formatted_address
            : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        this.cdr.detectChanges();
      });
    });

    this.cdr.detectChanges();
  }

  // ── Geolocation ─────────────────────────────────────────────────────────────

  useCurrentLocation(): void {
    if (!navigator.geolocation) return;
    this.geolocating = true;
    this.cdr.detectChanges();

    navigator.geolocation.getCurrentPosition(
      pos => {
        this.ngZone.run(() => {
          this.geolocating    = false;
          const lat           = pos.coords.latitude;
          const lng           = pos.coords.longitude;

          // ✅ Optional-chain on this.map — no cast needed, no TS2531.
          this.map?.setCenter({ lat, lng });
          this.map?.setZoom(15);

          this.setLocation(lat, lng);
        });
      },
      () => {
        this.ngZone.run(() => {
          this.geolocating = false;
          this.cdr.detectChanges();
        });
      },
      { timeout: 8_000 },
    );
  }

  // ── Dialog actions ──────────────────────────────────────────────────────────

  confirm(): void {
    if (this.selectedLat !== null && this.selectedLng !== null) {
      this.dialogRef.close({
        lat:     this.selectedLat,
        lng:     this.selectedLng,
        address: this.selectedAddress,
      } as LocationResult);
    }
  }

  cancel(): void { this.dialogRef.close(null); }
}
