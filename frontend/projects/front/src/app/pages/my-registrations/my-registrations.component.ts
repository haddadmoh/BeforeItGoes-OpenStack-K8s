import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { EventService, FrontParticipation } from '../../core/services/event.service';

@Component({
  selector: 'app-my-registrations',
  imports: [CommonModule, RouterLink],
  templateUrl: './my-registrations.component.html',
  styleUrl: './my-registrations.component.scss',
})
export class MyRegistrationsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly eventSvc   = inject(EventService);

  participations: FrontParticipation[] = [];
  isLoading    = true;
  errorMessage = '';
  successMessage = '';
  cancellingIds = new Set<number>();

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.eventSvc.getMyParticipations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.participations = data.sort((a, b) =>
            new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime()
          );
          this.isLoading = false;
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to load your registrations.');
          this.isLoading = false;
        },
      });
  }

  cancel(p: FrontParticipation): void {
    if (!confirm(`Cancel your registration for "${p.event.title}"?`)) return;

    this.cancellingIds.add(p.id);
    this.successMessage = '';
    this.errorMessage   = '';

    this.eventSvc.cancelParticipation(p.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.cancellingIds.delete(p.id);
          this.successMessage = `Registration for "${p.event.title}" cancelled.`;
          this.load();
        },
        error: (err) => {
          this.cancellingIds.delete(p.id);
          this.errorMessage = this.extractError(err, 'Failed to cancel registration.');
        },
      });
  }

  isCancelling(id: number): boolean {
    return this.cancellingIds.has(id);
  }

  canCancel(p: FrontParticipation): boolean {
    return p.status === 'REGISTERED' &&
      (p.event.status === 'UPCOMING' || p.event.status === 'ONGOING');
  }

  statusClass(s: string): string {
    const m: Record<string, string> = {
      REGISTERED: 'reg-badge--green',
      ATTENDED:   'reg-badge--blue',
      CANCELLED:  'reg-badge--grey',
    };
    return m[s] ?? '';
  }

  eventStatusClass(s: string): string {
    const m: Record<string, string> = {
      UPCOMING: 'reg-badge--green', ONGOING: 'reg-badge--blue',
      FULL: 'reg-badge--orange', FINISHED: 'reg-badge--grey',
      CANCELLED: 'reg-badge--red',
    };
    return m[s] ?? '';
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }
}