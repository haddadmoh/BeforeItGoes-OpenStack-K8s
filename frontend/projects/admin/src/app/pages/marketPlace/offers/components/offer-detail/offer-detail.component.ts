import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { Offer, OfferStatus } from '../../../models/offer.model';
import { AuthService } from '../../../../../core/services/auth.service';
import { OfferService } from '../../../services/offer.service';
import { ItemListComponent } from '../offer-items/item-list/item-list.component';

@Component({
  selector: 'app-offer-detail',
  imports: [CommonModule, RouterLink, ItemListComponent],
  templateUrl: './offer-detail.component.html',
  styleUrl: './offer-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfferDetailComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly offerService = inject(OfferService);
  private readonly authService = inject(AuthService);

  readonly canManage = computed(() => this.authService.currentRole() === 'ADMIN');
  readonly offer = signal<Offer | null>(null);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (Number.isNaN(id) || id <= 0) {
      this.errorMessage.set('Invalid offer identifier.');
      this.isLoading.set(false);
      return;
    }

    this.offerService
      .getOfferById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (offer) => {
          this.offer.set(offer);
          this.isLoading.set(false);
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load offer details.'));
          this.isLoading.set(false);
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
