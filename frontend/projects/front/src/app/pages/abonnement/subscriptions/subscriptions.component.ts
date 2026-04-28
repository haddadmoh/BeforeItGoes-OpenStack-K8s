import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { SubscriptionPlan, SubscriptionPlanService } from '../../../core/services/subscription-plan.service';
import { Subscription, SubscriptionService } from '../../../core/services/subscription.service';
import { TranslationService } from '../../../core/services/translation.service';
import { UiTranslatePipe } from '../../../shared/pipes/ui-translate.pipe';
import { NotificationsComponent } from '../../../pages/abonnement/notification/notifications.component';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [CommonModule, RouterModule, NotificationsComponent, UiTranslatePipe],
  templateUrl: './subscriptions.component.html',
  styleUrls: ['./subscriptions.component.scss'],
})
export class SubscriptionsComponent implements OnInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly planService = inject(SubscriptionPlanService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly authService = inject(AuthService);
  private readonly translationService = inject(TranslationService);
  private readonly router = inject(Router);

  plans: SubscriptionPlan[] = [];
  history: Subscription[] = [];
  activeSubscription: Subscription | null = null;
  recommendedPlan: string | null = null;
  errorMessage = '';
  successMessage = '';
  isLoadingPlans = true;
  isLoadingSubscription = false;
  isLoadingHistory = false;
  isLoadingRecommendation = false;
  actionPlanId: number | null = null;
  isCancelling = false;
  remainingDays = 0;
  progressPercent = 100;
  private remainingDaysInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.translatePage();
    this.loadPlans();
    this.loadUserSubscriptionData();
  }

  ngOnDestroy(): void {
    if (this.remainingDaysInterval) {
      clearInterval(this.remainingDaysInterval);
    }
  }

  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  get isPageLoading(): boolean {
    return this.isLoadingPlans || this.isLoadingSubscription;
  }

  loadRecommendation(): void {
    if (!this.isAuthenticated) {
      void this.router.navigate(['/sign-in'], { queryParams: { redirectTo: '/subscriptions', reason: 'auth' } });
      return;
    }

    this.isLoadingRecommendation = true;
    this.errorMessage = '';
    this.subscriptionService.getMyPlanRecommendation().subscribe({
      next: (response) => {
        this.recommendedPlan = response?.recommended_plan || null;
        this.isLoadingRecommendation = false;
        this.translatePage();
      },
      error: () => {
        this.errorMessage = 'Unable to load the AI recommendation right now.';
        this.isLoadingRecommendation = false;
      },
    });
  }

  subscribe(plan: SubscriptionPlan): void {
    if (!this.isAuthenticated) {
      void this.router.navigate(['/sign-in'], { queryParams: { redirectTo: '/subscriptions', reason: 'auth' } });
      return;
    }

    if (!plan.idSubscriptionPlan || this.isCurrentPlan(plan)) {
      return;
    }

    this.actionPlanId = plan.idSubscriptionPlan;
    this.errorMessage = '';
    this.subscriptionService.validateSubscription(plan.idSubscriptionPlan).subscribe({
      next: (validation) => {
        if (!validation.valid) {
          this.errorMessage = validation.message || 'This subscription cannot be started right now.';
          this.actionPlanId = null;
          return;
        }

        this.subscriptionService.createCheckoutSession(plan.idSubscriptionPlan!).subscribe({
          next: (res) => {
            window.location.href = res.url;
          },
          error: () => {
            this.errorMessage = 'Unable to start payment.';
            this.actionPlanId = null;
          },
        });
      },
      error: () => {
        this.errorMessage = 'Unable to validate this subscription.';
        this.actionPlanId = null;
      },
    });
  }

  cancelActiveSubscription(): void {
    if (!this.activeSubscription?.idSubscription) {
      return;
    }

    this.isCancelling = true;
    this.errorMessage = '';
    this.subscriptionService.cancelSubscription(this.activeSubscription.idSubscription).subscribe({
      next: () => {
        this.successMessage = 'Subscription cancelled successfully.';
        this.isCancelling = false;
        this.loadUserSubscriptionData();
      },
      error: () => {
        this.errorMessage = 'Unable to cancel your subscription.';
        this.isCancelling = false;
      },
    });
  }

  isCurrentPlan(plan: SubscriptionPlan): boolean {
    return this.activeSubscription?.subscriptionPlan?.idSubscriptionPlan === plan.idSubscriptionPlan;
  }

  isRecommended(plan: SubscriptionPlan): boolean {
    return !!this.recommendedPlan && this.recommendedPlan.toUpperCase() === plan.name.toUpperCase();
  }

  getPlanActionLabel(plan: SubscriptionPlan): string {
    if (this.isCurrentPlan(plan)) {
      return 'Current plan';
    }

    return this.activeSubscription ? 'Upgrade' : 'Subscribe';
  }

  getDiscountedPrice(plan: SubscriptionPlan): number {
    if (!plan.activeOffer?.discountPercentage) return plan.price;
    const discount = plan.activeOffer.discountPercentage;
    return +(plan.price - (plan.price * discount / 100)).toFixed(2);
  }

  getAnnualPrice(plan: SubscriptionPlan): number {
    const monthly = plan.activeOffer ? this.getDiscountedPrice(plan) : plan.price;
    return monthly * 12;
  }

  getStatusLabel(status: string | null | undefined): string {
    const labels: Record<string, string> = {
      ACTIVE: 'Active',
      INACTIVE: 'Inactive',
      EXPIRED: 'Expired',
      CANCELLED: 'Cancelled',
      SOLD_OUT: 'Sold out',
    };
    return labels[status ?? ''] ?? (status || 'Unknown');
  }

  getStatusClass(status: string | null | undefined): string {
    return `subscriptions-badge--${(status || 'unknown').toLowerCase().replace('_', '-')}`;
  }

  getTimerStateClass(): string {
    if (this.remainingDays === 0) return 'timer-danger';
    if (this.remainingDays <= 3) return 'timer-warning';
    return 'timer-normal';
  }

  private loadPlans(): void {
    this.isLoadingPlans = true;
    this.errorMessage = '';
    this.planService.getAllWithCount().subscribe({
      next: (data) => {
        this.plans = (data ?? [])
          .filter((plan) => plan.status === 'ACTIVE')
          .sort((a, b) => (b.subscribersCount ?? 0) - (a.subscribersCount ?? 0));
        this.isLoadingPlans = false;
        this.translatePage();
      },
      error: () => {
        this.errorMessage = 'Unable to load subscription plans.';
        this.plans = [];
        this.isLoadingPlans = false;
      },
    });
  }

  private loadUserSubscriptionData(): void {
    if (!this.isAuthenticated) {
      return;
    }

    this.loadActiveSubscription();
    this.loadHistory();
  }

  private loadActiveSubscription(): void {
    this.isLoadingSubscription = true;
    this.subscriptionService.getActiveSubscription().subscribe({
      next: (sub) => {
        this.activeSubscription = sub;
        this.calculateRemainingDays();
        this.startRemainingDaysTimer();
        this.isLoadingSubscription = false;
        this.translatePage();
      },
      error: () => {
        this.activeSubscription = null;
        this.isLoadingSubscription = false;
      },
    });
  }

  private loadHistory(): void {
    this.isLoadingHistory = true;
    this.subscriptionService.getHistory().subscribe({
      next: (subscriptions) => {
        this.history = subscriptions ?? [];
        this.isLoadingHistory = false;
        this.translatePage();
      },
      error: () => {
        this.history = [];
        this.isLoadingHistory = false;
      },
    });
  }

  private calculateRemainingDays(): void {
    if (!this.activeSubscription?.endDate || !this.activeSubscription?.startDate) {
      this.remainingDays = 0;
      this.progressPercent = 0;
      return;
    }

    const startDate = new Date(this.activeSubscription.startDate);
    const endDate = new Date(this.activeSubscription.endDate);
    const now = new Date();
    const totalTime = endDate.getTime() - startDate.getTime();
    const remainingTime = endDate.getTime() - now.getTime();

    this.remainingDays = Math.max(0, Math.ceil(remainingTime / (1000 * 60 * 60 * 24)));
    this.progressPercent = totalTime > 0 ? Math.max(0, Math.min(100, (remainingTime / totalTime) * 100)) : 0;
  }

  private startRemainingDaysTimer(): void {
    if (this.remainingDaysInterval) {
      clearInterval(this.remainingDaysInterval);
    }

    this.remainingDaysInterval = setInterval(() => this.calculateRemainingDays(), 1000 * 60 * 60);
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
