import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component, DestroyRef, ElementRef, OnInit, ViewChild,
  afterNextRender, inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl, FormBuilder, ReactiveFormsModule,
  ValidationErrors, ValidatorFn, Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import flatpickr from 'flatpickr';
import * as L from 'leaflet';

import { EventCategory } from '../../../core/models/event.model';
import { EventApiService } from '../../../core/services/event-api.service';

// ── Fix default Leaflet marker icons (Webpack asset issue) ─
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ── Custom validator: endDate must be after startDate ─────
const endAfterStart: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const start = group.get('startDate')?.value;
  const end   = group.get('endDate')?.value;
  if (!start || !end) return null;
  return new Date(end) > new Date(start) ? null : { endBeforeStart: true };
};

@Component({
  selector: 'app-event-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './event-form.component.html',
  styleUrl: './event-form.component.scss',
})
export class EventFormComponent implements OnInit {
  // ── DI ───────────────────────────────────────────────────
  private readonly destroyRef   = inject(DestroyRef);
  private readonly fb           = inject(FormBuilder);
  private readonly route        = inject(ActivatedRoute);
  private readonly router       = inject(Router);
  private readonly eventApi     = inject(EventApiService);

  // ── Template refs ────────────────────────────────────────
  @ViewChild('startRef', { static: false }) startRef!: ElementRef<HTMLInputElement>;
  @ViewChild('endRef',   { static: false }) endRef!:   ElementRef<HTMLInputElement>;
  @ViewChild('mapRef',   { static: false }) mapRef!:   ElementRef<HTMLDivElement>;

  // ── State ────────────────────────────────────────────────
  readonly categories: EventCategory[] = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];
  isEditMode   = false;
  editId: number | null = null;
  isLoading    = false;
  isSaving     = false;
  errorMessage = '';
  successMessage = '';

  // Map internals
  private map!: L.Map;
  private marker!: L.Marker;
  private searchTimeout: any;

  // Flatpickr instances
  private startPicker!: flatpickr.Instance;
  private endPicker!:   flatpickr.Instance;

  // ── Form ─────────────────────────────────────────────────
  readonly form = this.fb.group({
    title:           ['', [Validators.required, Validators.minLength(3)]],
    description:     [''],
    category:        ['', Validators.required],
    maxParticipants: [null as number | null, [Validators.min(1)]],
    startDate:       ['', Validators.required],
    endDate:         ['', Validators.required],
    // Location fields — controlled programmatically from map
    location:      ['', Validators.required],
    locationLabel: [''],
    latitude:      [null as number | null],
    longitude:     [null as number | null],
    // Search bar (not part of submission payload)
    locationSearch: [''],
  }, { validators: endAfterStart });

  // ── Lifecycle ────────────────────────────────────────────
  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.editId = +id;
      this.loadEvent(this.editId);
    }
  }

  constructor() {
    // afterNextRender: DOM is ready, ViewChild refs are available
    afterNextRender(() => {
      this.initFlatpickr();
      this.initMap();
    });
  }

  // ── Flatpickr ────────────────────────────────────────────
  private initFlatpickr(): void {
    const now = new Date();

    this.startPicker = flatpickr(this.startRef.nativeElement, {
      enableTime:  true,
      dateFormat:  'Y-m-d H:i',
      minDate:     now,
      time_24hr:   true,
      onChange: ([selected]) => {
        if (!selected) return;
        // Format to ISO without seconds for the form value
        this.form.controls.startDate.setValue(this.toIso(selected));
        // Update end picker's minDate
        this.endPicker?.set('minDate', selected);
        this.form.updateValueAndValidity();
      },
    }) as flatpickr.Instance;

    this.endPicker = flatpickr(this.endRef.nativeElement, {
      enableTime:  true,
      dateFormat:  'Y-m-d H:i',
      minDate:     now,
      time_24hr:   true,
      onChange: ([selected]) => {
        if (!selected) return;
        this.form.controls.endDate.setValue(this.toIso(selected));
        this.form.updateValueAndValidity();
      },
    }) as flatpickr.Instance;

    // Pre-fill dates in edit mode (after event loads)
  }

  private toIso(d: Date): string {
    // "2025-06-15T10:00:00" — backend expects LocalDateTime
    return d.toISOString().slice(0, 19);
  }

  // ── Leaflet map ──────────────────────────────────────────
  private initMap(): void {
    this.map = L.map(this.mapRef.nativeElement, {
      center: [36.8065, 10.1815], // default: Tunis
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.map);

    this.marker = L.marker([36.8065, 10.1815], { draggable: true }).addTo(this.map);

    // Click on map → reverse geocode
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.setMarker(e.latlng.lat, e.latlng.lng);
      this.reverseGeocode(e.latlng.lat, e.latlng.lng);
    });

    // Drag marker → reverse geocode
    this.marker.on('dragend', () => {
      const { lat, lng } = this.marker.getLatLng();
      this.reverseGeocode(lat, lng);
    });

    // If in edit mode and coords already loaded, centre the map
    if (this.isEditMode && this.form.value.latitude && this.form.value.longitude) {
      this.centreMap(this.form.value.latitude!, this.form.value.longitude!);
    }
  }

  private setMarker(lat: number, lng: number): void {
    this.marker.setLatLng([lat, lng]);
    this.form.controls.latitude.setValue(lat);
    this.form.controls.longitude.setValue(lng);
  }

  private centreMap(lat: number, lng: number): void {
    this.map?.setView([lat, lng], 15);
    this.marker?.setLatLng([lat, lng]);
  }

  private async reverseGeocode(lat: number, lng: number): Promise<void> {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
      const res  = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      const data = await res.json();
      const label = data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      this.form.controls.location.setValue(label);
      this.form.controls.locationLabel.setValue(label);
      this.form.controls.latitude.setValue(lat);
      this.form.controls.longitude.setValue(lng);
    } catch {
      // Geocode failed silently — coords still saved
    }
  }

  // ── Location search bar ──────────────────────────────────
  onLocationSearch(query: string): void {
    clearTimeout(this.searchTimeout);
    if (query.trim().length < 3) return;

    this.searchTimeout = setTimeout(async () => {
      try {
        const url  = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
        const res  = await fetch(url, { headers: { 'Accept-Language': 'en' } });
        const data = await res.json();
        if (data.length > 0) {
          const { lat, lon, display_name } = data[0];
          const latN = parseFloat(lat);
          const lonN = parseFloat(lon);
          this.centreMap(latN, lonN);
          this.form.controls.location.setValue(display_name);
          this.form.controls.locationLabel.setValue(display_name);
          this.form.controls.latitude.setValue(latN);
          this.form.controls.longitude.setValue(lonN);
        }
      } catch {
        // Search failed silently
      }
    }, 600);
  }

  // ── Load event for edit ───────────────────────────────────
  private loadEvent(id: number): void {
    this.isLoading = true;
    this.eventApi.getEventById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          this.form.patchValue({
            title:           event.title,
            description:     event.description,
            category:        event.category,
            maxParticipants: event.maxParticipants,
            startDate:       event.startDate.slice(0, 16),
            endDate:         event.endDate.slice(0, 16),
            location:        event.location,
            locationLabel:   event.locationLabel ?? '',
            latitude:        event.latitude,
            longitude:       event.longitude,
          });

          // Pre-fill Flatpickr inputs visually
          if (this.startPicker && event.startDate) {
            this.startPicker.setDate(event.startDate, false);
          }
          if (this.endPicker && event.endDate) {
            this.endPicker.setDate(event.endDate, false);
          }

          // Centre map if coords available
          if (event.latitude && event.longitude) {
            this.centreMap(event.latitude, event.longitude);
          }

          this.isLoading = false;
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to load event.');
          this.isLoading = false;
        },
      });
  }

  // ── Submit ────────────────────────────────────────────────
  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.isSaving = true;
    this.resetAlerts();

    const v = this.form.value;

    if (this.isEditMode && this.editId) {
      // For update we need to fetch the existing event first to preserve
      // fields like status, organizer, createdAt
      this.eventApi.getEventById(this.editId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (existing) => {
            const updated = {
              ...existing,
              title:           v.title!,
              description:     v.description ?? '',
              category:        v.category as EventCategory,
              maxParticipants: v.maxParticipants ?? null,
              startDate:       v.startDate!,
              endDate:         v.endDate!,
              location:        v.location!,
              locationLabel:   v.locationLabel ?? null,
              latitude:        v.latitude ?? null,
              longitude:       v.longitude ?? null,
            };
            this.eventApi.updateEvent(updated)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: () => {
                  this.isSaving = false;
                  this.router.navigate(['/admin/events']);
                },
                error: (err) => {
                  this.errorMessage = this.extractError(err, 'Failed to update event.');
                  this.isSaving = false;
                },
              });
          },
          error: (err) => {
            this.errorMessage = this.extractError(err, 'Failed to load event for update.');
            this.isSaving = false;
          },
        });
    } else {
      const dto = {
        title:           v.title!,
        description:     v.description ?? '',
        category:        v.category as EventCategory,
        maxParticipants: v.maxParticipants ?? null,
        startDate:       v.startDate!,
        endDate:         v.endDate!,
        location:        v.location!,
        locationLabel:   v.locationLabel ?? null,
        latitude:        v.latitude ?? null,
        longitude:       v.longitude ?? null,
      };
      this.eventApi.createEvent(dto)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.router.navigate(['/admin/events']);
          },
          error: (err) => {
            this.errorMessage = this.extractError(err, 'Failed to create event.');
            this.isSaving = false;
          },
        });
    }
  }

  // ── Validation helpers ────────────────────────────────────
  isInvalid(name: string): boolean {
    const ctrl = this.form.get(name);
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  hasGroupError(error: string): boolean {
    return !!(this.form.errors?.[error] &&
      this.form.get('startDate')?.touched &&
      this.form.get('endDate')?.touched);
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }

  private resetAlerts(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }
}