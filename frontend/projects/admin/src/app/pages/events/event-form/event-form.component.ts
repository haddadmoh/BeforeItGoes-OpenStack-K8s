import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewChecked, Component, DestroyRef, ElementRef,
  OnInit, ViewChild, inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule,
  ValidationErrors, ValidatorFn, Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import flatpickr from 'flatpickr';
import * as L from 'leaflet';

import { Event, EventCategory } from '../../../core/models/event.model';
import { EventApiService } from '../../../core/services/event-api.service';

// ── Validator ─────────────────────────────────────────────
const endAfterStart: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const start = g.get('startDate')?.value;
  const end   = g.get('endDate')?.value;
  if (!start || !end) return null;
  return new Date(end) > new Date(start) ? null : { endBeforeStart: true };
};

type AiLanguage = 'EN' | 'FR' | 'AR';

@Component({
  selector: 'app-event-form',
  imports: [CommonModule, ReactiveFormsModule,FormsModule, RouterLink],
  templateUrl: './event-form.component.html',
  styleUrl: './event-form.component.scss',
})
export class EventFormComponent implements OnInit, AfterViewChecked {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb         = inject(FormBuilder);
  private readonly route      = inject(ActivatedRoute);
  private readonly router     = inject(Router);
  private readonly eventApi   = inject(EventApiService);

  @ViewChild('startRef') startRef?: ElementRef<HTMLInputElement>;
  @ViewChild('endRef')   endRef?:   ElementRef<HTMLInputElement>;
  @ViewChild('mapRef')   mapRef?:   ElementRef<HTMLDivElement>;

  readonly categories: EventCategory[] = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];

  isEditMode = false;
  editId: number | null = null;
  isLoading  = false;
  isSaving   = false;
  errorMessage = '';

  // ── AI Description Generator ──────────────────────────
  aiExpanded = false;
  aiLanguage: AiLanguage = 'EN';
  aiNotes = '';
  aiGenerating = false;
  aiError = '';
  aiHasGenerated = false;
  aiLastDurationMs: number | null = null;
  private aiStreamSub: Subscription | null = null;

  // Track whether we've already initialized the DOM widgets
  private widgetsInitialized = false;
  private pendingEvent: Event | null = null;

  private map!: L.Map;
  private marker!: L.Marker;
  private searchTimeout: any;
  private startPicker!: flatpickr.Instance;
  private endPicker!:   flatpickr.Instance;

  readonly form = this.fb.group({
    title:           ['', [Validators.required, Validators.minLength(3)]],
    description:     [''],
    category:        ['', Validators.required],
    maxParticipants: [null as number | null, [Validators.min(1)]],
    startDate:       ['', Validators.required],
    endDate:         ['', Validators.required],
    location:        ['', Validators.required],
    locationLabel:   [''],
    latitude:        [null as number | null],
    longitude:       [null as number | null],
    locationSearch:  [''],
  }, { validators: endAfterStart });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.editId     = +id;
      this.loadEvent(this.editId);
    }
  }

  ngAfterViewChecked(): void {
    if (!this.widgetsInitialized && this.startRef?.nativeElement && this.mapRef?.nativeElement) {
      this.widgetsInitialized = true;
      this.initFlatpickr();
      this.initMap();
      if (this.pendingEvent) {
        setTimeout(() => {
          this.patchForm(this.pendingEvent!);
          this.pendingEvent = null;
        }, 50);
      }
    }
  }

  // ── Flatpickr ─────────────────────────────────────────
  private initFlatpickr(): void {
    this.startPicker = flatpickr(this.startRef!.nativeElement, {
      enableTime: true,
      dateFormat: 'Y-m-d H:i',
      minDate:    this.isEditMode ? undefined : new Date(),
      time_24hr:  true,
      onChange: ([selected]) => {
        if (!selected) return;
        this.form.controls.startDate.setValue(this.toIso(selected));
        this.endPicker?.set('minDate', selected);
        this.form.updateValueAndValidity();
      },
    }) as flatpickr.Instance;

    this.endPicker = flatpickr(this.endRef!.nativeElement, {
      enableTime: true,
      dateFormat: 'Y-m-d H:i',
      minDate:    this.isEditMode ? undefined : new Date(),
      time_24hr:  true,
      onChange: ([selected]) => {
        if (!selected) return;
        this.form.controls.endDate.setValue(this.toIso(selected));
        this.form.updateValueAndValidity();
      },
    }) as flatpickr.Instance;
  }

  private toIso(d: Date): string {
    return d.toISOString().slice(0, 19);
  }

  // ── Leaflet ───────────────────────────────────────────
  private initMap(): void {
    this.map = L.map(this.mapRef!.nativeElement, {
      center: [36.8065, 10.1815],
      zoom: 12,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.map);

    this.marker = L.marker([36.8065, 10.1815], { draggable: true }).addTo(this.map);

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.setMarker(e.latlng.lat, e.latlng.lng);
      this.reverseGeocode(e.latlng.lat, e.latlng.lng);
    });

    this.marker.on('dragend', () => {
      const { lat, lng } = this.marker.getLatLng();
      this.reverseGeocode(lat, lng);
    });

    // Fix Leaflet size calculation after DOM settles
    setTimeout(() => this.map?.invalidateSize(), 100);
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
      const res  = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { 'Accept-Language': 'en' } },
      );
      const data = await res.json();
      const label = data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      this.form.controls.location.setValue(label);
      this.form.controls.locationLabel.setValue(label);
      this.form.controls.latitude.setValue(lat);
      this.form.controls.longitude.setValue(lng);
    } catch { /* silent */ }
  }

  onLocationSearch(query: string): void {
    clearTimeout(this.searchTimeout);
    if (query.trim().length < 3) return;
    this.searchTimeout = setTimeout(async () => {
      try {
        const res  = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
          { headers: { 'Accept-Language': 'en' } },
        );
        const data = await res.json();
        if (data.length > 0) {
          const { lat, lon, display_name } = data[0];
          const latN = parseFloat(lat), lonN = parseFloat(lon);
          this.centreMap(latN, lonN);
          this.form.controls.location.setValue(display_name);
          this.form.controls.locationLabel.setValue(display_name);
          this.form.controls.latitude.setValue(latN);
          this.form.controls.longitude.setValue(lonN);
        }
      } catch { /* silent */ }
    }, 600);
  }

  // ── Load event ────────────────────────────────────────
  private loadEvent(id: number): void {
    this.isLoading = true;
    this.eventApi.getEventById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          this.isLoading = false;
          if (this.widgetsInitialized) {
            setTimeout(() => this.patchForm(event), 50);
          } else {
            this.pendingEvent = event;
          }
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to load event.');
          this.isLoading = false;
        },
      });
  }

  private patchForm(event: Event): void {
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
    this.startPicker?.setDate(event.startDate, false);
    this.endPicker?.setDate(event.endDate, false);
    if (event.latitude && event.longitude) {
      this.centreMap(event.latitude, event.longitude);
    }
  }

  // ══ AI Description Generator ══════════════════════════
  toggleAi(): void {
    this.aiExpanded = !this.aiExpanded;
    // Layout changed — tell Leaflet to recompute its size
    setTimeout(() => this.map?.invalidateSize(), 250);
  }

  setAiLanguage(lang: AiLanguage): void {
    this.aiLanguage = lang;
  }

  canGenerate(): boolean {
    const titleValid    = !!this.form.controls.title.value
                          && this.form.controls.title.value.trim().length >= 3;
    const categoryValid = !!this.form.controls.category.value;
    return titleValid && categoryValid && !this.aiGenerating;
  }

  generate(): void {
    if (!this.canGenerate()) return;

    const startTime = Date.now();
    this.aiGenerating = true;
    this.aiError = '';
    this.aiLastDurationMs = null;

    // Clear existing description so streaming is visually clean
    this.form.controls.description.setValue('');

    let accumulated = '';

    this.aiStreamSub = this.eventApi.generateDescription({
      title:    this.form.controls.title.value!.trim(),
      category: this.form.controls.category.value!,
      notes:    this.aiNotes.trim(),
      language: this.aiLanguage,
    }).subscribe({
      next: (chunk) => {
        accumulated += chunk;
        this.form.controls.description.setValue(accumulated);
      },
      error: (err) => {
        this.aiGenerating = false;
        this.aiError = this.translateAiError(err);
      },
      complete: () => {
        this.aiGenerating = false;
        this.aiHasGenerated = true;
        this.aiLastDurationMs = Date.now() - startTime;
        // If stream completed but produced nothing, show a message
        if (!accumulated.trim()) {
          this.aiError = 'AI returned an empty response. Please try again.';
        }
      },
    });
  }

  regenerate(): void {
    this.generate();
  }

  private translateAiError(err: any): string {
    const msg = err?.message ?? '';
    if (msg.includes('429'))  return 'Too many requests. Please wait a minute and try again.';
    if (msg.includes('401') || msg.includes('403')) return 'Session expired. Please sign in again.';
    if (msg.includes('500') || msg.includes('503')) return 'AI service is temporarily unavailable.';
    return 'Could not reach the AI assistant. Please write the description manually.';
  }

  languageLabel(lang: AiLanguage): string {
    return { EN: 'English', FR: 'Français', AR: 'العربية' }[lang];
  }

  durationSeconds(): string {
    if (!this.aiLastDurationMs) return '';
    return (this.aiLastDurationMs / 1000).toFixed(1);
  }

  // ══ Submit ════════════════════════════════════════════
  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.isSaving = true;
    this.errorMessage = '';
    const v = this.form.value;

    if (this.isEditMode && this.editId) {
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
                next: () => { this.isSaving = false; this.router.navigate(['/admin/events']); },
                error: (err) => { this.errorMessage = this.extractError(err, 'Failed to update event.'); this.isSaving = false; },
              });
          },
          error: (err) => { this.errorMessage = this.extractError(err, 'Failed to load event.'); this.isSaving = false; },
        });
    } else {
      this.eventApi.createEvent({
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
      })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => { this.isSaving = false; this.router.navigate(['/admin/events']); },
          error: (err) => { this.errorMessage = this.extractError(err, 'Failed to create event.'); this.isSaving = false; },
        });
    }
  }

  // ── Validation ────────────────────────────────────────
  isInvalid(name: string): boolean {
    const c = this.form.get(name);
    return !!(c?.invalid && c?.touched);
  }

  hasGroupError(error: string): boolean {
    return !!(this.form.errors?.[error]
      && this.form.get('startDate')?.touched
      && this.form.get('endDate')?.touched);
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }
}