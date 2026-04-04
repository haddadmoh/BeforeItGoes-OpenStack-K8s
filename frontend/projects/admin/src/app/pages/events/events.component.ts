import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component, DestroyRef, ElementRef, OnInit, ViewChild,
  afterNextRender, inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';

import { Event, EventCategory, EventStatus } from '../../core/models/event.model';
import { EventApiService } from '../../core/services/event-api.service';

interface Toast {
  id: number;
  type: 'success' | 'danger' | 'warning';
  message: string;
}

@Component({
  selector: 'app-events',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss',
})
export class EventsComponent implements OnInit {
  private readonly destroyRef  = inject(DestroyRef);
  private readonly fb          = inject(FormBuilder);
  private readonly eventApi    = inject(EventApiService);

  // ── Map modal ─────────────────────────────────────────────
  @ViewChild('modalMapRef') modalMapRef!: ElementRef<HTMLDivElement>;
  private modalMap: L.Map | null = null;
  selectedEvent: Event | null = null;

  // ── State ─────────────────────────────────────────────────
  readonly statuses: EventStatus[]   = ['UPCOMING', 'ONGOING', 'FINISHED', 'CANCELLED', 'FULL'];
  readonly categories: EventCategory[] = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];

  allEvents: Event[] = [];
  filtered:  Event[] = [];
  isLoading  = true;
  toasts: Toast[] = [];
  private toastCounter = 0;

  readonly filterForm = this.fb.group({
    query:    [''],
    status:   [''],
    category: [''],
  });

  constructor() {
    afterNextRender(() => {
      // Bootstrap modal event — init map when modal is shown
      const modalEl = document.getElementById('locationModal');
      if (modalEl) {
        modalEl.addEventListener('shown.bs.modal', () => this.initModalMap());
        modalEl.addEventListener('hidden.bs.modal', () => this.destroyModalMap());
      }
    });
  }

  ngOnInit(): void {
    this.load();
    this.filterForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());
  }

  load(): void {
    this.isLoading = true;
    this.eventApi.getEvents()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (events) => {
          this.allEvents = events;
          this.applyFilters();
          this.isLoading = false;
        },
        error: (err) => {
          this.showToast('danger', this.extractError(err, 'Failed to load events.'));
          this.isLoading = false;
        },
      });
  }

  applyFilters(): void {
    const { query, status, category } = this.filterForm.value;
    const q = (query ?? '').toLowerCase();
    this.filtered = this.allEvents.filter(e => {
      const mq = !q || e.title.toLowerCase().includes(q) || e.location.toLowerCase().includes(q);
      const ms = !status   || e.status   === status;
      const mc = !category || e.category === category;
      return mq && ms && mc;
    });
  }

  clearFilters(): void {
    this.filterForm.reset({ query: '', status: '', category: '' });
  }

  // ── Actions ───────────────────────────────────────────────
  cancel(event: Event): void {
    if (!window.confirm(`Cancel event "${event.title}"?\nAll participants will be notified.`)) return;

    this.eventApi.cancelEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast('warning', `Event "${event.title}" has been cancelled.`);
          this.load();
        },
        error: (err) => this.showToast('danger', this.extractError(err, 'Failed to cancel event.')),
      });
  }

  delete(event: Event): void {
    if (!window.confirm(`Permanently delete "${event.title}"?\nThis action cannot be undone.`)) return;

    this.eventApi.deleteEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showToast('success', `Event "${event.title}" deleted successfully.`);
          this.load();
        },
        error: (err) => this.showToast('danger', this.extractError(err, 'Failed to delete event.')),
      });
  }

  // ── Map modal ─────────────────────────────────────────────
  openMap(event: Event): void {
    if (!event.latitude || !event.longitude) return;
    this.selectedEvent = event;

    // Trigger Bootstrap modal
    const modalEl = document.getElementById('locationModal');
    if (modalEl && (window as any).bootstrap?.Modal) {
      const modal = new (window as any).bootstrap.Modal(modalEl);
      modal.show();
    }
  }

  private initModalMap(): void {
    if (!this.selectedEvent?.latitude || !this.selectedEvent?.longitude) return;
    if (!this.modalMapRef?.nativeElement) return;

    const lat = this.selectedEvent.latitude;
    const lng = this.selectedEvent.longitude;

    this.modalMap = L.map(this.modalMapRef.nativeElement, {
      center: [lat, lng],
      zoom: 15,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(this.modalMap);

    L.marker([lat, lng])
      .addTo(this.modalMap)
      .bindPopup(`<strong>${this.selectedEvent.title}</strong><br>${this.selectedEvent.locationLabel || this.selectedEvent.location}`)
      .openPopup();
  }

  private destroyModalMap(): void {
    this.modalMap?.remove();
    this.modalMap = null;
    this.selectedEvent = null;
  }

  // ── Toast system ──────────────────────────────────────────
  showToast(type: Toast['type'], message: string): void {
    const id = ++this.toastCounter;
    this.toasts.push({ id, type, message });
    setTimeout(() => this.dismissToast(id), 4000);
  }

  dismissToast(id: number): void {
    this.toasts = this.toasts.filter(t => t.id !== id);
  }

  // ── Helpers ───────────────────────────────────────────────
  statusBadgeClass(status: EventStatus): string {
    const map: Record<EventStatus, string> = {
      UPCOMING:  'bg-label-primary',
      ONGOING:   'bg-label-success',
      FINISHED:  'bg-label-secondary',
      CANCELLED: 'bg-label-danger',
      FULL:      'bg-label-warning',
    };
    return map[status] ?? 'bg-label-secondary';
  }

  categoryIcon(category: EventCategory): string {
    const map: Record<EventCategory, string> = {
      CAMPAIGN:   'bx-megaphone',
      MARKET:     'bx-store',
      WORKSHOP:   'bx-wrench',
      COLLECTION: 'bx-package',
      OTHER:      'bx-calendar',
    };
    return map[category] ?? 'bx-calendar';
  }

  categoryBadgeClass(category: EventCategory): string {
    const map: Record<EventCategory, string> = {
      CAMPAIGN:   'bg-label-info',
      MARKET:     'bg-label-success',
      WORKSHOP:   'bg-label-warning',
      COLLECTION: 'bg-label-primary',
      OTHER:      'bg-label-secondary',
    };
    return map[category] ?? 'bg-label-secondary';
  }

  canCancel(event: Event): boolean {
    return event.status !== 'CANCELLED' && event.status !== 'FINISHED';
  }

  hasCoords(event: Event): boolean {
    return event.latitude != null && event.longitude != null;
  }

  spotsLabel(event: Event): string {
    if (event.maxParticipants == null) return 'Unlimited';
    return `${event.availableSpots} / ${event.maxParticipants}`;
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }
}