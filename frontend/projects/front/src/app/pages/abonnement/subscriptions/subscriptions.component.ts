import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { SubscriptionPlan, SubscriptionPlanService } from '../../../core/services/subscription-plan.service';
import { SubscriptionService, Subscription } from '../../../core/services/subscription.service';
import { AuthService } from '../../../core/services/auth.service';
import { Router, RouterModule } from '@angular/router';
import { NotificationsComponent } from '../../../pages/abonnement/notification/notifications.component';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [CommonModule, RouterModule, NotificationsComponent],
  templateUrl: './subscriptions.component.html',
  styleUrls: ['./subscriptions.component.scss'],
})
export class SubscriptionsComponent implements OnInit {

  private planService = inject(SubscriptionPlanService);
  private subscriptionService = inject(SubscriptionService);
  private authService = inject(AuthService);
  private router = inject(Router);

  plans: SubscriptionPlan[] = [];
  isLoading = true;
  isLoadingSubscription = true;
  buttonLoading = false;

  activeSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.loadActiveSubscription();
    this.loadPlans();
  }

  // 🔹 Charger abonnement actif
  private loadActiveSubscription(): void {
    const user = this.authService.session();

    if (!user?.userId) {
      this.isLoadingSubscription = false;
      return;
    }

    this.subscriptionService.getActiveSubscription().subscribe({
      next: (sub) => {
        this.activeSubscription = sub;
        this.isLoadingSubscription = false;
      },
      error: (err) => {
        console.error("Erreur récupération abonnement actif:", err);
        this.isLoadingSubscription = false;
      }
    });
  }

  // 🔥 IMPORTANT : utiliser WITH COUNT
  private loadPlans(): void {
    this.planService.getAllWithCount().subscribe({
      next: (data) => {
        // Filtrer plans actifs
        this.plans = data.filter(p => p.status === 'ACTIVE');

        // 🔥 Tri par popularité (BEST SELLER)
        this.plans.sort((a, b) => (b.subscribersCount ?? 0) - (a.subscribersCount ?? 0));

        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        alert("Erreur chargement plans");
        this.isLoading = false;
      }
    });
  }

  // 🔹 Souscription
  subscribe(plan: SubscriptionPlan): void {
    if (!this.authService.session()?.token) {
      alert("Connecte-toi !");
      return;
    }

    if (this.activeSubscription) {
      alert("Vous avez déjà un abonnement actif.");
      return;
    }

    this.buttonLoading = true;

    this.subscriptionService.validateSubscription(plan.idSubscriptionPlan!).subscribe({
      next: (validation) => {
        if (!validation.valid) {
          alert(validation.message);
          this.buttonLoading = false;
          return;
        }

        this.subscriptionService.createCheckoutSession(plan.idSubscriptionPlan!).subscribe({
          next: (res) => {
            window.location.href = res.url;
          },
          error: (err) => {
            console.error(err);
            alert("Erreur paiement");
            this.buttonLoading = false;
          }
        });
      },
      error: (err) => {
        console.error(err);
        alert("Erreur validation");
        this.buttonLoading = false;
      }
    });
  }

  goToSubscription(): void {
    this.router.navigate(['/my-subscription']);
  }

  isExpiringSoon(): boolean {
    if (!this.activeSubscription?.endDate) return false;

    const endDate = new Date(this.activeSubscription.endDate);
    const now = new Date();
    const diffDays = (endDate.getTime() - now.getTime()) / (1000 * 3600 * 24);

    return diffDays <= 3;
  }

  isCurrentPlan(plan: SubscriptionPlan): boolean {
    if (!this.activeSubscription?.subscriptionPlan) return false;

    return this.activeSubscription.subscriptionPlan.idSubscriptionPlan === plan.idSubscriptionPlan;
  }

  isPageLoading(): boolean {
    return this.isLoading || this.isLoadingSubscription;
  }
}
