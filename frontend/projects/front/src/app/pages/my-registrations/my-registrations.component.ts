import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';

import {
  EventCategory, EventService, FrontParticipation, ParticipationStatus,
} from '../../core/services/event.service';

@Component({
  selector: 'app-my-registrations',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './my-registrations.component.html',
  styleUrl: './my-registrations.component.scss',
})
export class MyRegistrationsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly eventSvc   = inject(EventService);

  // ── QR Code ───────────────────────────────────────────
  // Map of participationId → base64 QR image
  qrImages = new Map<number, string>();
  // Your PC's local IP for LAN access from phone
  // private readonly LOCAL_IP = '192.168.1.2';

  private readonly LOCAL_IP = 'localhost';
  private readonly FRONT_PORT = '4200';

  private async generateQrCodes(participations: FrontParticipation[]): Promise<void> {
    for (const p of participations) {
      if (p.status === 'REGISTERED' && 
          p.event.status !== 'CANCELLED' && 
          p.event.status !== 'FINISHED' && 
          p.qrToken && 
          !this.qrImages.has(p.id)) {
        const url = `http://${this.LOCAL_IP}:${this.FRONT_PORT}/checkin?token=${p.qrToken}`;
        try {
          const dataUrl = await QRCode.toDataURL(url, {
            width: 200,
            margin: 2,
            color: { dark: '#1a1a1a', light: '#ffffff' },
          });
          this.qrImages.set(p.id, dataUrl);
        } catch { /* silent */ }
      }
    }
  }

  getQrImage(id: number): string | null {
    return this.qrImages.get(id) ?? null;
  }

  // ── Data ──────────────────────────────────────────────
  allParticipations: FrontParticipation[] = [];
  filtered: FrontParticipation[] = [];
  isLoading      = true;
  errorMessage   = '';
  successMessage = '';
  cancellingIds  = new Set<number>();

  // ── Filters ───────────────────────────────────────────
  searchQuery      = '';
  selectedStatus   = '';
  selectedCategory = '';

  readonly statuses: ParticipationStatus[] = ['REGISTERED', 'ATTENDED', 'CANCELLED'];
  readonly categories: EventCategory[]     = ['CAMPAIGN', 'MARKET', 'WORKSHOP', 'COLLECTION', 'OTHER'];

  // ── Pagination ────────────────────────────────────────
  currentPage  = 1;
  pageSize     = 5;

  get totalPages(): number {
    return Math.ceil(this.filtered.length / this.pageSize);
  }

  get paginated(): FrontParticipation[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.eventSvc.getMyParticipations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.allParticipations = data.sort((a, b) =>
            new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime()
          );
          this.applyFilters();
          this.isLoading = false;
          this.generateQrCodes(data);
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Failed to load your registrations.');
          this.isLoading = false;
        },
      });
  }

  // ── Filters ───────────────────────────────────────────
  applyFilters(): void {
    const q = this.searchQuery.toLowerCase();
    this.filtered = this.allParticipations.filter(p => {
      const mq = !q || p.event.title.toLowerCase().includes(q);
      const ms = !this.selectedStatus   || p.status           === this.selectedStatus;
      const mc = !this.selectedCategory || p.event.category   === this.selectedCategory;
      return mq && ms && mc;
    });
    this.currentPage = 1;
  }

  clearFilters(): void {
    this.searchQuery      = '';
    this.selectedStatus   = '';
    this.selectedCategory = '';
    this.applyFilters();
  }

  // ── Pagination ────────────────────────────────────────
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  // ── Confirm modal ─────────────────────────────────────────
  confirmMessage = '';
  pendingCancelParticipation: FrontParticipation | null = null;

  openCancelConfirm(p: FrontParticipation): void {
    this.pendingCancelParticipation = p;
    this.confirmMessage = `Cancel your registration for "${p.event.title}"?`;
  }

  onConfirm(): void {
    if (!this.pendingCancelParticipation) return;
    const p = this.pendingCancelParticipation;
    this.pendingCancelParticipation = null;
    this.confirmMessage = '';
    this.doCancel(p);
  }

  onConfirmCancel(): void {
    this.pendingCancelParticipation = null;
    this.confirmMessage = '';
  }

  // ── Cancel ────────────────────────────────────────────
  doCancel(p: FrontParticipation): void {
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

  canAddToCalendar(p: FrontParticipation): boolean {
  return p.status === 'REGISTERED' &&
    (p.event.status === 'UPCOMING' || p.event.status === 'ONGOING');
}

  // ── Helpers ───────────────────────────────────────────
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
      UPCOMING:  'reg-badge--green',
      ONGOING:   'reg-badge--blue',
      FULL:      'reg-badge--orange',
      FINISHED:  'reg-badge--grey',
      CANCELLED: 'reg-badge--red',
    };
    return m[s] ?? '';
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error?.message) return err.error.message;
    return fallback;
  }

  exportIcal(participationId: number): void {
  this.eventSvc.exportIcal(participationId);
  }
}