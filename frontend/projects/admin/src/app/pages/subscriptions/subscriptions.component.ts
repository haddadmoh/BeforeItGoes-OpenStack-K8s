import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import {
  AdminSubscription,
  AdminSubscriptionService,
  AdminSubscriptionStatus,
} from '../../core/services/admin-subscription.service';

@Component({
  selector: 'app-admin-subscriptions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe, DatePipe],
  templateUrl: './subscriptions.component.html',
  styleUrl: './subscriptions.component.scss',
})
export class SubscriptionsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly subscriptionService = inject(AdminSubscriptionService);

  readonly filterForm = this.formBuilder.group({
    user: [''],
    plan: [''],
    status: [''],
    fromDate: [''],
    toDate: [''],
  });

  subscriptions: AdminSubscription[] = [];
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  page = 0;
  size = 10;
  totalPages = 0;
  totalElements = 0;
  selectedSubscription: AdminSubscription | null = null;

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  loadSubscriptions(page = this.page): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.page = page;

    const rawFilters = this.filterForm.getRawValue();
    const filters = {
      ...rawFilters,
      status: rawFilters.status as AdminSubscriptionStatus | '' | null,
    };

    this.subscriptionService.getSubscriptions(filters, this.page, this.size)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.subscriptions = response.content;
          this.totalPages = response.totalPages;
          this.totalElements = response.totalElements;
          this.page = response.number;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Unable to load user subscriptions.';
          this.isLoading = false;
        },
      });
  }

  applyFilters(): void {
    this.loadSubscriptions(0);
  }

  clearFilters(): void {
    this.filterForm.reset({ user: '', plan: '', status: '', fromDate: '', toDate: '' });
    this.loadSubscriptions(0);
  }

  openDetails(subscription: AdminSubscription): void {
    this.selectedSubscription = subscription;
  }

  closeDetails(): void {
    this.selectedSubscription = null;
  }

  cancel(subscription: AdminSubscription): void {
    if (!window.confirm(`Cancel subscription #${subscription.id}?`)) {
      return;
    }

    this.subscriptionService.cancel(subscription.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.replaceSubscription(updated);
          this.successMessage = 'Subscription cancelled.';
        },
        error: () => {
          this.errorMessage = 'Unable to cancel this subscription.';
        },
      });
  }

  updateStatus(subscription: AdminSubscription, status: AdminSubscriptionStatus): void {
    this.subscriptionService.updateStatus(subscription.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.replaceSubscription(updated);
          this.successMessage = 'Subscription status updated.';
        },
        error: () => {
          this.errorMessage = 'Unable to update this subscription.';
        },
      });
  }

  pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index);
  }

  statusClass(status: string): string {
    return `subscriptions-admin__status subscriptions-admin__status--${status.toLowerCase()}`;
  }

  private replaceSubscription(updated: AdminSubscription): void {
    this.subscriptions = this.subscriptions.map((subscription) =>
      subscription.id === updated.id ? updated : subscription,
    );
    if (this.selectedSubscription?.id === updated.id) {
      this.selectedSubscription = updated;
    }
  }
}
