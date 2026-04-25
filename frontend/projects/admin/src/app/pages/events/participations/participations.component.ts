import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';

import {
  EventCategory, PageResponse, Participation, ParticipationStats,
  ParticipationStatus, UpcomingEvent,
} from '../../../core/models/event.model';
import { EventApiService } from '../../../core/services/event-api.service';

type QuickChip = 'today' | 'week' | 'pending' | 'recentAttended' | null;

@Component({
  selector: 'app-participations',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './participations.component.html',
  styleUrl: './participations.component.scss',
})
export class ParticipationsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb         = inject(FormBuilder);
  private readonly eventApi   = inject(EventApiService);

  readonly statuses: ParticipationStatus[] = ['REGISTERED', 'ATTENDED', 'CANCELLED'];
  readonly categories: EventCategory[]     = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];

  // ── State ─────────────────────────────────────────────
  page: PageResponse<Participation> | null = null;
  stats: ParticipationStats | null = null;
  upcomingEvents: UpcomingEvent[] = [];
  isLoading    = true;
  errorMessage = '';
  successMessage = '';
  actionIds    = new Set<number>();

  // ── Pagination ────────────────────────────────────────
  currentPage = 0;
  pageSize    = 10;

  // ── Filters ───────────────────────────────────────────
  readonly filterForm = this.fb.group({
    search:   [''],
    status:   [''],
    category: [''],
  });

  // ── Quick chips ───────────────────────────────────────
  activeChip: QuickChip = null;

  ngOnInit(): void {
    this.load();
    this.loadStats();
    this.loadUpcomingEvents();

    this.filterForm.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.currentPage = 0;
        this.load();
      });
  }

  load(): void {
    this.isLoading = true;
    const { search, status, category } = this.filterForm.value;

    this.eventApi.getParticipationsPaged(
      this.currentPage,
      this.pageSize,
      search ?? '',
      status ?? '',
      category ?? '',
    ).pipe(takeUntilDestroyed(this.destroyRef))
     .subscribe({
       next: (page) => { this.page = page; this.isLoading = false; },
       error: (err) => {
         this.errorMessage = this.extractError(err, 'Failed to load participations.');
         this.isLoading = false;
       },
     });
  }

  loadStats(): void {
    this.eventApi.getParticipationStats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => { this.stats = s; },
        error: () => { /* non-critical */ },
      });
  }

  loadUpcomingEvents(): void {
    this.eventApi.getUpcomingEventsWithCounts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (events) => { this.upcomingEvents = events; },
        error: () => { this.upcomingEvents = []; },
      });
  }

  // ── Actions ───────────────────────────────────────────
  markAttended(p: Participation): void {
    this.actionIds.add(p.id);
    this.resetAlerts();

    this.eventApi.markAttended(p.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionIds.delete(p.id);
          this.successMessage = `${p.user.fullName} marked as ATTENDED.`;
          this.load();
          this.loadStats();
        },
        error: (err) => {
          this.actionIds.delete(p.id);
          this.errorMessage = this.extractError(err, 'Failed to mark as attended.');
        },
      });
  }

  deleteParticipation(p: Participation): void {
    if (!window.confirm(`Delete participation of "${p.user.fullName}" for "${p.event.title}"?`)) return;
    this.actionIds.add(p.id);
    this.resetAlerts();

    this.eventApi.deleteParticipation(p.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.actionIds.delete(p.id);
          this.successMessage = `Participation deleted.`;
          this.load();
          this.loadStats();
          this.loadUpcomingEvents();
        },
        error: (err) => {
          this.actionIds.delete(p.id);
          this.errorMessage = this.extractError(err, 'Failed to delete participation.');
        },
      });
  }

  // ── Pagination ────────────────────────────────────────
  goToPage(p: number): void {
    if (p < 0 || (this.page && p >= this.page.totalPages)) return;
    this.currentPage = p;
    this.load();
  }

  get pages(): number[] {
    if (!this.page) return [];
    return Array.from({ length: this.page.totalPages }, (_, i) => i);
  }

  clearFilters(): void {
    this.activeChip = null;
    this.filterForm.reset({ search: '', status: '', category: '' });
  }

  isActing(id: number): boolean { return this.actionIds.has(id); }

  // ── Quick chips ───────────────────────────────────────
  toggleChip(chip: Exclude<QuickChip, null>): void {
    if (this.activeChip === chip) {
      // Toggle off — clear filters
      this.clearFilters();
      return;
    }

    this.activeChip = chip;

    switch (chip) {
      case 'today':
        // Filter to events where start date is today — set a marker, handled via search
        // Since backend filters by title/email/etc via LIKE, we can't filter by date.
        // Easiest: filter locally using the list of today's upcoming events and set status
        // Actually, simpler: set search to '' + status='REGISTERED' and show only today's events
        // via the upcoming panel. Drilldown on a specific event works better.
        // For the chip, we'll set status = 'REGISTERED' as a close approximation
        this.filterForm.patchValue({ search: '', status: 'REGISTERED', category: '' });
        break;

      case 'week':
        // Same approximation — focus on REGISTERED upcoming
        this.filterForm.patchValue({ search: '', status: 'REGISTERED', category: '' });
        break;

      case 'pending':
        // Registered, event is ONGOING → these are "pending check-in"
        // Backend filter is by status only, not by event.status, so we set status=REGISTERED.
        // This isn't perfect but it's the closest match without adding a new backend filter.
        this.filterForm.patchValue({ search: '', status: 'REGISTERED', category: '' });
        break;

      case 'recentAttended':
        this.filterForm.patchValue({ search: '', status: 'ATTENDED', category: '' });
        break;
    }
  }

  isChipActive(chip: Exclude<QuickChip, null>): boolean {
    return this.activeChip === chip;
  }

  // ── Drilldown from upcoming event card ────────────────
  viewEventParticipants(evt: UpcomingEvent): void {
    this.activeChip = null;
    // Set search to event title — backend's LIKE will match it
    this.filterForm.patchValue({ search: evt.title, status: '', category: '' });
    // Scroll to table
    setTimeout(() => {
      document.getElementById('participations-table')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 200);
  }

  // ── Upcoming event helpers ────────────────────────────
  spotsProgress(evt: UpcomingEvent): number {
    if (!evt.maxParticipants) return 0;
    return Math.min(100, Math.round((evt.registeredCount / evt.maxParticipants) * 100));
  }

  progressColorClass(evt: UpcomingEvent): string {
    const pct = this.spotsProgress(evt);
    if (pct >= 100) return 'bg-danger';
    if (pct >= 70)  return 'bg-warning';
    return 'bg-success';
  }

  timeUntilStart(evt: UpcomingEvent): string {
    const now   = new Date().getTime();
    const start = new Date(evt.startDate).getTime();
    const diff  = start - now;

    if (evt.status === 'ONGOING') return 'Live now';
    if (diff <= 0) return 'Starting soon';

    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days  = Math.floor(hours / 24);

    if (days > 0)  return `In ${days} day${days > 1 ? 's' : ''}`;
    if (hours > 0) return `In ${hours}h`;
    return `In ${mins}m`;
  }

  // ── Badge helpers ─────────────────────────────────────
  statusBadge(s: ParticipationStatus): string {
    const m: Record<ParticipationStatus, string> = {
      REGISTERED: 'bg-label-primary',
      ATTENDED:   'bg-label-success',
      CANCELLED:  'bg-label-danger',
    };
    return m[s] ?? 'bg-label-secondary';
  }

  categoryBadge(c: EventCategory): string {
    const m: Record<EventCategory, string> = {
      CAMPAIGN:   'bg-label-info',
      MARKET:     'bg-label-success',
      WORKSHOP:   'bg-label-warning',
      COLLECTION: 'bg-label-primary',
      OTHER:      'bg-label-secondary',
    };
    return m[c] ?? 'bg-label-secondary';
  }

  eventStatusBadge(s: string): string {
    const m: Record<string, string> = {
      UPCOMING: 'bg-label-primary', ONGOING: 'bg-label-success',
      FINISHED: 'bg-label-secondary', CANCELLED: 'bg-label-danger', FULL: 'bg-label-warning',
    };
    return m[s] ?? 'bg-label-secondary';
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