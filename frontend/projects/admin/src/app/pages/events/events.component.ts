import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Event, EventCategory, EventStatus } from '../../core/models/event.model';
import { EventApiService } from '../../core/services/event-api.service';

@Component({
  selector: 'app-events',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss',
})
export class EventsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly eventApi = inject(EventApiService);

  readonly statuses: EventStatus[] = ['UPCOMING', 'ONGOING', 'FINISHED', 'CANCELLED', 'FULL'];
  readonly categories: EventCategory[] = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];

  allEvents: Event[] = [];
  filtered: Event[] = [];
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  readonly filterForm = this.fb.group({
    query: [''],
    status: [''],
    category: [''],
  });

  ngOnInit(): void {
    this.load();
    this.filterForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyFilters());
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.eventApi.getEvents()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (events) => {
          this.allEvents = events;
          this.applyFilters();
          this.isLoading = false;
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to load events.');
          this.isLoading = false;
        },
      });
  }

  applyFilters(): void {
    const { query, status, category } = this.filterForm.value;
    const q = (query ?? '').toLowerCase();

    this.filtered = this.allEvents.filter(e => {
      const matchQuery = !q || e.title.toLowerCase().includes(q) || e.location.toLowerCase().includes(q);
      const matchStatus = !status || e.status === status;
      const matchCategory = !category || e.category === category;
      return matchQuery && matchStatus && matchCategory;
    });
  }

  clearFilters(): void {
    this.filterForm.reset({ query: '', status: '', category: '' });
  }

  cancel(event: Event): void {
    if (!window.confirm(`Cancel event "${event.title}"? This cannot be undone.`)) return;
    this.resetAlerts();

    this.eventApi.cancelEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage = `Event "${event.title}" cancelled.`;
          this.load();
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to cancel event.');
        },
      });
  }

  delete(event: Event): void {
    if (!window.confirm(`Permanently delete "${event.title}"?`)) return;
    this.resetAlerts();

    this.eventApi.deleteEvent(event.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage = `Event "${event.title}" deleted.`;
          this.load();
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to delete event.');
        },
      });
  }

  // ── Helpers ──────────────────────────────────────────────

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

  spotsLabel(event: Event): string {
    if (event.maxParticipants == null) return 'Unlimited';
    return `${event.availableSpots} / ${event.maxParticipants}`;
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