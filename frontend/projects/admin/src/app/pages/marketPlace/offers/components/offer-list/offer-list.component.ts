import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';

import { Offer, OfferStatus } from '../../../models/offer.model';
import { AuthService } from '../../../../../core/services/auth.service';
import { NotificationService } from '../../../../../core/services/notification.service';
import { OfferService } from '../../../services/offer.service';
import { ConfirmDialogComponent } from '../../../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-offer-list',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatDialogModule],
  templateUrl: './offer-list.component.html',
  styleUrl: './offer-list.component.scss',
})
export class OfferListComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly offerService = inject(OfferService);
  private readonly notificationService = inject(NotificationService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);

  readonly statuses: OfferStatus[] = ['ACTIVE', 'SOLD_OUT', 'EXPIRED', 'ARCHIVED'];
  readonly page = signal(0);
  readonly size = signal(10);
  readonly totalElements = signal(0);
  readonly totalPages = computed(() => {
    const pages = Math.ceil(this.totalElements() / this.size());
    return pages > 0 ? pages : 1;
  });
  readonly canManage = computed(() => this.authService.currentRole() === 'ADMIN');

  readonly offers = signal<Offer[]>([]);
  readonly isLoading = signal(false);
  readonly deletingOfferId = signal<number | null>(null);
  readonly errorMessage = signal('');

  readonly filterForm = this.formBuilder.group({
    search: [''],
    status: [''],
  });

  ngOnInit(): void {
    this.loadOffers();

    this.filterForm.valueChanges
      .pipe(debounceTime(250), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(0);
        this.loadOffers();
      });
  }

  loadOffers(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.offerService
      .getOffers({
        search: this.filterForm.controls.search.value ?? '',
        status: (this.filterForm.controls.status.value as OfferStatus | '' | null) ?? '',
        page: this.page(),
        size: this.size(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.offers.set(response.content);
          this.page.set(response.number);
          this.size.set(response.size || 10);
          this.totalElements.set(response.totalElements);
          this.isLoading.set(false);
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load offers.'));
          this.isLoading.set(false);
        },
      });
  }

  clearFilters(): void {
    this.filterForm.reset({ search: '', status: '' });
  }

  changePage(direction: 'next' | 'prev'): void {
    const nextPage = direction === 'next' ? this.page() + 1 : this.page() - 1;
    if (nextPage < 0 || nextPage >= this.totalPages()) {
      return;
    }

    this.page.set(nextPage);
    this.loadOffers();
  }

  deleteOffer(offer: Offer): void {
    if (!this.canManage()) {
      return;
    }

    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      autoFocus: false,
      restoreFocus: true,
      data: {
        title: 'Delete Offer',
        message: `You are about to delete "${offer.title}". This action cannot be undone.`,
        confirmLabel: 'Delete offer',
        cancelLabel: 'Cancel',
        icon: 'delete_forever',
        confirmIcon: 'delete_forever',
        tone: 'danger',
      },
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) {
          this.performDeleteOffer(offer);
        }
      });
  }

  private performDeleteOffer(offer: Offer): void {
    if (!this.canManage()) {
      return;
    }

    this.deletingOfferId.set(offer.id);
    this.errorMessage.set('');

    this.offerService
      .deleteOffer(offer.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success('Offer deleted successfully.');
          this.deletingOfferId.set(null);
          this.loadOffers();
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to delete this offer.'));
          this.deletingOfferId.set(null);
        },
      });
  }

  statusBadgeClass(status: OfferStatus): string {
    if (status === 'ACTIVE') {
      return 'bg-label-success';
    }
    if (status === 'SOLD_OUT') {
      return 'bg-label-warning';
    }
    if (status === 'EXPIRED') {
      return 'bg-label-danger';
    }

    return 'bg-label-secondary';
  }

  formatTnd(value: number): string {
    const cleanValue = Number(value);
    return `${cleanValue} TND`;
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    return fallback;
  }
}
