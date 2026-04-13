import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  Component, DestroyRef, ElementRef, OnInit, ViewChild,
  afterNextRender, computed, inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';

import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';

import { AuthService } from '../../core/services/auth.service';
import {
  EventCategory, EventService, EventStatus, FrontEvent,
} from '../../core/services/event.service';
import { environment } from '../../../environments/environment';

interface WeatherInfo {
  temp: number;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-events',
  imports: [CommonModule, FormsModule, RouterLink, DatePipe, FullCalendarModule],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss',
})
export class EventsComponent implements OnInit {
  private readonly destroyRef  = inject(DestroyRef);
  private readonly eventSvc    = inject(EventService);
  private readonly authService = inject(AuthService);
  private readonly router      = inject(Router);
  private readonly http        = inject(HttpClient);

  @ViewChild('mapRef') mapRef!: ElementRef<HTMLDivElement>;

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());

  // ── State ─────────────────────────────────────────────
  allEvents: FrontEvent[] = [];
  filtered:  FrontEvent[] = [];
  isLoading  = true;
  errorMessage   = '';
  successMessage = '';

  registeringIds     = new Set<number>();
  registeredEventIds = new Set<number>();

  // Track participation status per event id
  participationStatusMap = new Map<number, string>();

  // ── View ──────────────────────────────────────────────
  view: 'calendar' | 'map' = 'calendar';

  // ── Filters ───────────────────────────────────────────
  searchQuery      = '';
  selectedCategory = '';

  readonly categories: EventCategory[] = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];

  // ── Weather ───────────────────────────────────────────
  weatherMap = new Map<string, WeatherInfo>();
  private readonly weatherUrl = `${environment.apiBaseUrl}/weather/forecast`;

  // ── FullCalendar ──────────────────────────────────────
  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev',
      center: 'title',
      right: 'next',
    },
    height: 'auto',
    editable: false,
    selectable: false,
    eventClick: (arg: EventClickArg) => {
      const id = Number(arg.event.id);
      const found = this.allEvents.find(e => e.id === id);
      if (found) this.openModal(found);
    },
    eventDisplay: 'block',
    dayMaxEvents: 3,
    events: []
  };

  // ── Map ───────────────────────────────────────────────
  private map!: L.Map;
  private mapInitialized = false;

  // ── Detail modal ──────────────────────────────────────
  selectedEvent: FrontEvent | null = null;

  constructor() {
    afterNextRender(() => {});
  }

  ngOnInit(): void {
    this.load();
    this.fetchWeather();
  }

  // ── Data loading ──────────────────────────────────────
  load(): void {
    this.isLoading = true;
    this.eventSvc.getEvents()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (events) => {
          this.allEvents = events.filter(e =>
            e.status === 'UPCOMING' || e.status === 'ONGOING' || e.status === 'FULL'
          );
          this.applyFilters();
          this.isLoading = false;
          if (this.authService.getToken()) this.loadRegisteredIds();
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to load events.');
          this.isLoading = false;
        },
      });
  }

  private loadRegisteredIds(): void {
    this.eventSvc.getMyParticipations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (participations) => {
          this.registeredEventIds = new Set<number>();
          this.participationStatusMap = new Map<number, string>();
          participations
            .filter(p => p.status === 'REGISTERED' || p.status === 'ATTENDED')
            .forEach(p => {
              this.registeredEventIds.add(p.event.id);
              this.participationStatusMap.set(p.event.id, p.status);
            });
        },
        error: () => {},
      });
  }

  getParticipationStatus(eventId: number): string {
  return this.participationStatusMap.get(eventId) ?? 'REGISTERED';
  }

  // ── Weather ───────────────────────────────────────────
  private fetchWeather(): void {
    this.http.get<any>(this.weatherUrl).subscribe({
      next: (data) => {
        for (const item of data.list) {
          const dateKey = item.dt_txt.slice(0, 10);
          if (!this.weatherMap.has(dateKey) || item.dt_txt.includes('12:00')) {
            this.weatherMap.set(dateKey, {
              temp: Math.round(item.main.temp),
              icon: item.weather[0].icon,
              description: item.weather[0].description,
            });
          }
        }
        this.injectWeatherBadges();
      },
      error: () => {},
    });
  }

  private injectWeatherBadges(): void {
  this.weatherMap.forEach((w, dateKey) => {
    // Find the cell by data-date attribute that FullCalendar adds
    const cell = document.querySelector(`[data-date="${dateKey}"] .fc-daygrid-day-top`);
    if (!cell || cell.querySelector('.cal-weather-badge')) return;

    const weatherEl = document.createElement('div');
    weatherEl.className = 'cal-weather-badge';
    weatherEl.innerHTML = `<img src="https://openweathermap.org/img/wn/${w.icon}.png" /><span>${w.temp}°</span>`;
    cell.appendChild(weatherEl);
  });
  }

  private addWeatherToCell(arg: any): void {
    const dateKey = arg.date.toISOString().slice(0, 10);
    const w = this.weatherMap.get(dateKey);
    if (!w) return;

    const el = arg.el.querySelector('.fc-daygrid-day-top');
    if (!el) return;

    const weatherEl = document.createElement('div');
    weatherEl.className = 'cal-weather-badge';
    weatherEl.innerHTML = `<img src="https://openweathermap.org/img/wn/${w.icon}.png" /><span>${w.temp}°</span>`;
    el.appendChild(weatherEl);
  }

  getWeather(date: Date): WeatherInfo | null {
    return this.weatherMap.get(date.toISOString().slice(0, 10)) ?? null;
  }

  getWeatherForEvent(event: FrontEvent): WeatherInfo | null {
    return this.getWeather(new Date(event.startDate));
  }

  weatherIconUrl(icon: string): string {
    return `https://openweathermap.org/img/wn/${icon}.png`;
  }

  // ── Filters ───────────────────────────────────────────
  applyFilters(): void {
    const q = this.searchQuery.toLowerCase();
    this.filtered = this.allEvents.filter(e => {
      const mq = !q || e.title.toLowerCase().includes(q) || (e.locationLabel ?? e.location).toLowerCase().includes(q);
      const mc = !this.selectedCategory || e.category === this.selectedCategory;
      return mq && mc;
    });
    this.updateCalendarEvents();
    if (this.mapInitialized) this.refreshMapPins();
  }

  private updateCalendarEvents(): void {
    const fcEvents: EventInput[] = this.filtered.map(e => ({
      id:        String(e.id),
      title:     e.title,
      start:     e.startDate,
      end:       e.endDate,
      color:     this.categoryColor(e.category),
      extendedProps: { event: e },
    }));
    this.calendarOptions = { ...this.calendarOptions, events: fcEvents };
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.selectedCategory = '';
    this.applyFilters();
  }

  // ── View toggle ───────────────────────────────────────
  switchView(v: 'calendar' | 'map'): void {
    this.view = v;
    if (v === 'map' && !this.mapInitialized) {
      setTimeout(() => this.initMap(), 100);
    }
  }

  // ── Detail modal ──────────────────────────────────────
  openModal(event: FrontEvent): void {
    this.selectedEvent = event;
  }

  closeModal(): void {
    this.selectedEvent = null;
  }

  // ── Register ──────────────────────────────────────────
    register(event: FrontEvent): void {
      if (!this.authService.getToken()) {
        this.closeModal();
        this.router.navigate(['/sign-in']);
        return;
      }
      if (event.status === 'FULL') return;
      if (this.isAlreadyRegistered(event.id)) return; // already covers both REGISTERED and ATTENDED

    this.registeringIds.add(event.id);
    this.successMessage = '';
    this.errorMessage   = '';

    this.eventSvc.register(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.registeringIds.delete(event.id);
          this.registeredEventIds.add(event.id);
          this.successMessage = `You have registered for "${event.title}"!`;
          this.closeModal();
        },
        error: (err) => {
          this.registeringIds.delete(event.id);
          this.errorMessage = this.extractError(err, 'Failed to register.');
        },
      });
  }

  isAlreadyRegistered(eventId: number): boolean {
    return this.registeredEventIds.has(eventId);
  }

  isRegistering(eventId: number): boolean {
    return this.registeringIds.has(eventId);
  }

  canRegister(event: FrontEvent): boolean {
    return event.status === 'UPCOMING' || event.status === 'ONGOING';
  }

  // ── Map ───────────────────────────────────────────────
  private initMap(): void {
    if (!this.mapRef?.nativeElement) return;

    this.map = L.map(this.mapRef.nativeElement, {
      center: [36.8065, 10.1815],
      zoom: 7,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.map);

    this.mapInitialized = true;
    this.refreshMapPins();
  }

  private refreshMapPins(): void {
    this.map.eachLayer(layer => {
      if (layer instanceof L.Marker) this.map.removeLayer(layer);
    });

    this.filtered
      .filter(e => e.latitude && e.longitude)
      .forEach(e => {
        const icon = L.divIcon({
          className: '',
          html: `<div class="event-map-pin event-map-pin--${e.status.toLowerCase()}" title="${e.title}">
                   <i class="fas fa-map-marker-alt"></i>
                 </div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 32],
        });

        const marker = L.marker([e.latitude!, e.longitude!], { icon }).addTo(this.map);
        // Click pin → open detail modal instead of Leaflet popup
        marker.on('click', () => this.openModal(e));
      });
  }

  // ── Helpers ───────────────────────────────────────────
  categoryLabel(c: EventCategory): string {
    const m: Record<EventCategory, string> = {
      CAMPAIGN: '📢 Campaign', MARKET: '🛒 Market',
      WORKSHOP: '🔧 Workshop', COLLECTION: '📦 Collection', OTHER: '📅 Other',
    };
    return m[c] ?? c;
  }

  categoryColor(c: EventCategory): string {
    const m: Record<EventCategory, string> = {
      CAMPAIGN: '#e74c3c', MARKET: '#27ae60',
      WORKSHOP: '#f39c12', COLLECTION: '#2980b9', OTHER: '#8e44ad',
    };
    return m[c] ?? '#76b82a';
  }

  spotsLabel(e: FrontEvent): string {
    if (e.maxParticipants == null) return 'Open attendance';
    if (e.status === 'FULL') return 'Event full';
    return `${e.availableSpots} spot${e.availableSpots === 1 ? '' : 's'} left`;
  }

  statusClass(s: EventStatus): string {
    const m: Record<EventStatus, string> = {
      UPCOMING: 'badge--green', ONGOING: 'badge--blue',
      FULL: 'badge--orange', FINISHED: 'badge--grey', CANCELLED: 'badge--red',
    };
    return m[s] ?? '';
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }

}