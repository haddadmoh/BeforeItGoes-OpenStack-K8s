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

interface ConfirmConfig {
  title: string;
  message: string;
  confirmLabel: string;
  confirmClass: string;
  icon: string;
  action: () => void;
}

@Component({
  selector: 'app-events',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss',
})
export class EventsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb         = inject(FormBuilder);
  private readonly eventApi   = inject(EventApiService);

  // ── Map modal ─────────────────────────────────────────
  @ViewChild('modalMapRef') modalMapRef!: ElementRef<HTMLDivElement>;
  private modalMap: L.Map | null = null;
  selectedEvent: Event | null = null;

  // ── Confirm modal ─────────────────────────────────────
  confirmConfig: ConfirmConfig | null = null;
  private confirmModalInstance: any = null;

  // ── State ─────────────────────────────────────────────
  readonly statuses: EventStatus[]     = ['UPCOMING', 'ONGOING', 'FINISHED', 'CANCELLED', 'FULL'];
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
      // Location map modal
      const locationModal = document.getElementById('locationModal');
      if (locationModal) {
        locationModal.addEventListener('shown.bs.modal',  () => this.initModalMap());
        locationModal.addEventListener('hidden.bs.modal', () => this.destroyModalMap());
      }

      // Confirm modal — grab instance once
      const confirmModalEl = document.getElementById('confirmModal');
      if (confirmModalEl && (window as any).bootstrap?.Modal) {
        this.confirmModalInstance = new (window as any).bootstrap.Modal(confirmModalEl);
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

  // ── Actions with custom confirm ────────────────────────
  cancel(event: Event): void {
    this.openConfirm({
      title: 'Cancel Event',
      message: `Are you sure you want to cancel <strong>${event.title}</strong>?<br><span class="text-muted small">All registered participants will be affected.</span>`,
      confirmLabel: 'Yes, Cancel Event',
      confirmClass: 'btn-warning',
      icon: 'bx-x-circle text-warning',
      action: () => {
        this.eventApi.cancelEvent(event.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.showToast('warning', `"${event.title}" has been cancelled.`);
              this.load();
            },
            error: (err) => this.showToast('danger', this.extractError(err, 'Failed to cancel event.')),
          });
      },
    });
  }

  delete(event: Event): void {
    this.openConfirm({
      title: 'Delete Event',
      message: `Are you sure you want to permanently delete <strong>${event.title}</strong>?<br><span class="text-danger small">This action cannot be undone.</span>`,
      confirmLabel: 'Yes, Delete',
      confirmClass: 'btn-danger',
      icon: 'bx-trash text-danger',
      action: () => {
        this.eventApi.deleteEvent(event.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.showToast('success', `"${event.title}" deleted successfully.`);
              this.load();
            },
            error: (err) => this.showToast('danger', this.extractError(err, 'Failed to delete event.')),
          });
      },
    });
  }

  // ── Confirm modal ─────────────────────────────────────
  private openConfirm(config: ConfirmConfig): void {
    this.confirmConfig = config;
    this.confirmModalInstance?.show();
  }

  onConfirm(): void {
    this.confirmModalInstance?.hide();
    this.confirmConfig?.action();
    this.confirmConfig = null;
  }

  onConfirmCancel(): void {
    this.confirmModalInstance?.hide();
    this.confirmConfig = null;
  }

  // ── Location map modal ────────────────────────────────
  openMap(event: Event): void {
    if (!event.latitude || !event.longitude) return;
    this.selectedEvent = event;
    const modalEl = document.getElementById('locationModal');
    if (modalEl && (window as any).bootstrap?.Modal) {
      new (window as any).bootstrap.Modal(modalEl).show();
    }
  }

  private initModalMap(): void {
    if (!this.selectedEvent?.latitude || !this.selectedEvent?.longitude) return;
    if (!this.modalMapRef?.nativeElement) return;
    const { latitude: lat, longitude: lng } = this.selectedEvent;

    this.modalMap = L.map(this.modalMapRef.nativeElement, { center: [lat!, lng!], zoom: 15 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors', maxZoom: 19,
    }).addTo(this.modalMap);
    L.marker([lat!, lng!])
      .addTo(this.modalMap)
      .bindPopup(`<strong>${this.selectedEvent.title}</strong><br>${this.selectedEvent.locationLabel || this.selectedEvent.location}`)
      .openPopup();
  }

  private destroyModalMap(): void {
    this.modalMap?.remove();
    this.modalMap = null;
    this.selectedEvent = null;
  }

  // ── Toast ─────────────────────────────────────────────
  showToast(type: Toast['type'], message: string): void {
    const id = ++this.toastCounter;
    this.toasts.push({ id, type, message });
    setTimeout(() => this.dismissToast(id), 4000);
  }

  dismissToast(id: number): void {
    this.toasts = this.toasts.filter(t => t.id !== id);
  }

  // ── Helpers ───────────────────────────────────────────
  statusBadgeClass(s: EventStatus): string {
    const m: Record<EventStatus, string> = {
      UPCOMING: 'bg-label-primary', ONGOING: 'bg-label-success',
      FINISHED: 'bg-label-secondary', CANCELLED: 'bg-label-danger', FULL: 'bg-label-warning',
    };
    return m[s] ?? 'bg-label-secondary';
  }

  categoryIcon(c: EventCategory): string {
    const m: Record<EventCategory, string> = {
      CAMPAIGN: 'bx-megaphone', MARKET: 'bx-store', WORKSHOP: 'bx-wrench',
      COLLECTION: 'bx-package', OTHER: 'bx-calendar',
    };
    return m[c] ?? 'bx-calendar';
  }

  categoryBadgeClass(c: EventCategory): string {
    const m: Record<EventCategory, string> = {
      CAMPAIGN: 'bg-label-info', MARKET: 'bg-label-success', WORKSHOP: 'bg-label-warning',
      COLLECTION: 'bg-label-primary', OTHER: 'bg-label-secondary',
    };
    return m[c] ?? 'bg-label-secondary';
  }

  canCancel(e: Event): boolean {
    return e.status !== 'CANCELLED' && e.status !== 'FINISHED';
  }

  hasCoords(e: Event): boolean {
    return e.latitude != null && e.longitude != null;
  }

  spotsLabel(e: Event): string {
    if (e.maxParticipants == null) return 'Unlimited';
    return `${e.availableSpots} / ${e.maxParticipants}`;
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }
}