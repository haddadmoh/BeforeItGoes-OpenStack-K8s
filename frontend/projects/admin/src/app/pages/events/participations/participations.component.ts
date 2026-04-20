import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';

import {
  EventCategory, PageResponse, Participation, ParticipationStatus,
} from '../../../core/models/event.model';
import { EventApiService } from '../../../core/services/event-api.service';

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

  ngOnInit(): void {
    this.load();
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
    this.filterForm.reset({ search: '', status: '', category: '' });
  }

  isActing(id: number): boolean { return this.actionIds.has(id); }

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

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }

  private resetAlerts(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }
}