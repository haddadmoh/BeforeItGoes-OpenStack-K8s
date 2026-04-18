import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, DestroyRef, ElementRef, EventEmitter, Output, ViewChild, inject, signal } from '@angular/core';
import { catchError, finalize, of } from 'rxjs';

import { LocationSearchService, ReverseGeocodeResult } from '../../../core/services/location-search.service';

type LeafletMap = {
  setView: (coords: [number, number], zoom: number) => LeafletMap;
  on: (eventName: string, handler: (event: { latlng: { lat: number; lng: number } }) => void) => LeafletMap;
  remove: () => void;
};

type LeafletMarker = {
  setLatLng: (coords: [number, number]) => LeafletMarker;
  addTo: (map: LeafletMap) => LeafletMarker;
};

type LeafletNamespace = {
  map: (element: HTMLElement, options?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, options?: Record<string, unknown>) => { addTo: (map: LeafletMap) => unknown };
  marker: (coords: [number, number], options?: Record<string, unknown>) => LeafletMarker;
};

declare global {
  interface Window {
    L?: LeafletNamespace;
  }
}

const TUNISIA_CENTER: [number, number] = [34.117, 9.336];
const TUNISIA_ZOOM = 6;

@Component({
  selector: 'app-location-map-modal',
  imports: [CommonModule],
  templateUrl: './location-map-modal.component.html',
  styleUrl: './location-map-modal.component.scss',
})
export class LocationMapModalComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly locationSearchService = inject(LocationSearchService);

  @ViewChild('mapHost') private readonly mapHost?: ElementRef<HTMLDivElement>;

  @Output() closed = new EventEmitter<void>();
  @Output() locationSelected = new EventEmitter<ReverseGeocodeResult>();

  readonly isLoadingMap = signal(true);
  readonly isResolvingLocation = signal(false);
  readonly errorMessage = signal('');
  readonly selectedLocation = signal<ReverseGeocodeResult | null>(null);

  private map: LeafletMap | null = null;
  private marker: LeafletMarker | null = null;

  async ngAfterViewInit(): Promise<void> {
    try {
      await this.ensureLeafletLoaded();
      this.initializeMap();
      this.isLoadingMap.set(false);
    } catch {
      this.isLoadingMap.set(false);
      this.errorMessage.set('The map could not be loaded right now. Please try again in a moment.');
    }
  }

  close(): void {
    this.closed.emit();
  }

  confirmSelection(): void {
    const location = this.selectedLocation();
    if (!location) {
      return;
    }

    this.locationSelected.emit(location);
  }

  useCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.errorMessage.set('Geolocation is not supported in this browser.');
      return;
    }

    this.errorMessage.set('');
    this.isResolvingLocation.set(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.handleMapSelection(position.coords.latitude, position.coords.longitude, 14);
      },
      () => {
        this.isResolvingLocation.set(false);
        this.errorMessage.set('Unable to retrieve your current location. You can still pick a point manually on the map.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  private initializeMap(): void {
    const leaflet = window.L;
    const host = this.mapHost?.nativeElement;
    if (!leaflet || !host) {
      throw new Error('Leaflet is unavailable.');
    }

    this.map = leaflet.map(host, {
      zoomControl: true,
      attributionControl: true,
    }).setView(TUNISIA_CENTER, TUNISIA_ZOOM);

    leaflet
      .tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      })
      .addTo(this.map);

    this.map.on('click', (event) => {
      const lat = event.latlng.lat;
      const lng = event.latlng.lng;
      this.handleMapSelection(lat, lng);
    });
  }

  private handleMapSelection(latitude: number, longitude: number, zoom = 15): void {
    const leaflet = window.L;
    if (!leaflet || !this.map) {
      return;
    }

    this.errorMessage.set('');
    this.isResolvingLocation.set(true);
    this.map.setView([latitude, longitude], zoom);

    if (!this.marker) {
      this.marker = leaflet.marker([latitude, longitude], { riseOnHover: true }).addTo(this.map);
    } else {
      this.marker.setLatLng([latitude, longitude]);
    }

    this.locationSearchService
      .reverseGeocode(latitude, longitude)
      .pipe(
        catchError(() => {
          this.errorMessage.set('The selected point was saved, but the address could not be resolved automatically.');
          return of({
            city: '',
            postalCode: '',
            address: '',
            displayName: `Latitude ${latitude.toFixed(5)}, Longitude ${longitude.toFixed(5)}`,
            latitude,
            longitude,
          } satisfies ReverseGeocodeResult);
        }),
        finalize(() => this.isResolvingLocation.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.selectedLocation.set(result);
      });
  }

  private async ensureLeafletLoaded(): Promise<void> {
    if (window.L) {
      return;
    }

    await Promise.all([
      this.loadStyle('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
      this.loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'),
    ]);
  }

  private loadScript(source: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-leaflet-script="${source}"]`);
      if (existing) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = source;
      script.async = true;
      script.dataset['leafletScript'] = source;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Unable to load Leaflet script.'));
      document.head.appendChild(script);
    });
  }

  private loadStyle(source: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`link[data-leaflet-style="${source}"]`);
      if (existing) {
        resolve();
        return;
      }

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = source;
      link.dataset['leafletStyle'] = source;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error('Unable to load Leaflet styles.'));
      document.head.appendChild(link);
    });
  }
}
