import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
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
export class SubscriptionsComponent implements OnInit, OnDestroy {

  private planService = inject(SubscriptionPlanService);
  private subscriptionService = inject(SubscriptionService);
  private authService = inject(AuthService);
  private router = inject(Router);

  plans: SubscriptionPlan[] = [];
  isLoading = true;
  isLoadingSubscription = true;
  isLoadingRecommendation = false;
  buttonLoading = false;

  activeSubscription: Subscription | null = null;
  recommendedPlan: string | null = null;
  remainingDays: number = 0;
  progressPercent: number = 100;
  private remainingDaysInterval: any;

  ngOnInit(): void {
    this.loadActiveSubscription();
    this.loadPlans();
    //this.loadRecommendation();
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
        this.calculateRemainingDays();
        this.startRemainingDaysTimer();
        this.isLoadingSubscription = false;
      },
      error: (err) => {
        console.error('Erreur récupération abonnement actif:', err);
        this.isLoadingSubscription = false;
      }
    });
  }

  // 🔹 Charger recommandation IA
  loadRecommendation(): void {
    const user = this.authService.session();
    if (!user?.userId || !user?.token) {
      this.isLoadingRecommendation = false;
      return;
    }

    this.isLoadingRecommendation = true;

    this.subscriptionService.getMyPlanRecommendation().subscribe({
      next: (response) => {
        console.log('Recommendation response:', response);
        this.recommendedPlan = response?.recommended_plan || null;
        this.isLoadingRecommendation = false;

        if (this.activeSubscription) {
          alert('Vous avez déjà un abonnement actif. Voici la recommandation pour votre prochain abonnement.');
        }
      },
      error: (err) => {
        console.error('Erreur chargement recommandation IA:', err);
        console.error('Status:', err.status);
        console.error('Error body:', err.error);
        this.isLoadingRecommendation = false;
        alert('Erreur recommandation IA : ' + err.status);
      }
    });
  }

  // 🔥 Charger les plans avec l'offre active
  private loadPlans(): void {
    this.planService.getAllWithCount().subscribe({
      next: (data) => {
        console.log('PLANS BACKEND 👉', data);

        const mappedPlans: SubscriptionPlan[] = data.map(plan => {
          return {
            ...plan
          } as SubscriptionPlan;
        });

        this.plans = mappedPlans.filter(p => p.status === 'ACTIVE');

        // 🔥 Tri par popularité (BEST SELLER)
        this.plans.sort((a, b) => (b.subscribersCount ?? 0) - (a.subscribersCount ?? 0));

        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        alert('Erreur chargement plans');
        this.isLoading = false;
      }
    });
  }

  // 🔹 Souscription
  subscribe(plan: SubscriptionPlan): void {
    if (!this.authService.session()?.token) {
      alert('Connecte-toi !');
      return;
    }

    if (this.activeSubscription) {
      alert('Vous avez déjà un abonnement actif.');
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
            alert('Erreur paiement');
            this.buttonLoading = false;
          }
        });
      },
      error: (err) => {
        console.error(err);
        alert('Erreur validation');
        this.buttonLoading = false;
      }
    });
  }

  goToSubscription(): void {
    this.router.navigate(['/my-subscription']);
  }

  // 🔹 Vérifier si l'abonnement actif expire bientôt
  isExpiringSoon(): boolean {
    if (!this.activeSubscription?.endDate) return false;

    const endDate = new Date(this.activeSubscription.endDate);
    const now = new Date();
    const diffDays = (endDate.getTime() - now.getTime()) / (1000 * 3600 * 24);

    return diffDays >= 0 && diffDays <= 3;
  }

  // 🔹 Vérifier si c'est le plan courant
  isCurrentPlan(plan: SubscriptionPlan): boolean {
    if (!this.activeSubscription?.subscriptionPlan) return false;
    return this.activeSubscription.subscriptionPlan.idSubscriptionPlan === plan.idSubscriptionPlan;
  }

  isPageLoading(): boolean {
    return this.isLoading || this.isLoadingSubscription;
  }

  // 🔹 Calculer le prix avec réduction
  getDiscountedPrice(plan: SubscriptionPlan): number {
    if (!plan.activeOffer?.discountPercentage) return plan.price;
    const discount = plan.activeOffer.discountPercentage;
    return +(plan.price - (plan.price * discount / 100)).toFixed(2);
  }

  getAnnualPrice(plan: any): number {
    const monthly = plan.activeOffer ? this.getDiscountedPrice(plan) : plan.price;
    return monthly * 12;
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

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

    const totalTime = end.getTime() - start.getTime();
    const remainingTime = end.getTime() - today.getTime();

    const diffDays = Math.ceil(remainingTime / (1000 * 60 * 60 * 24));
    this.remainingDays = diffDays > 0 ? diffDays : 0;

    if (totalTime > 0) {
      const rawPercent = (remainingTime / totalTime) * 100;
      this.progressPercent = Math.max(0, Math.min(100, rawPercent));
    } else {
      this.progressPercent = 0;
    }
  }

  private startRemainingDaysTimer(): void {
    this.calculateRemainingDays();

    if (this.remainingDaysInterval) {
      clearInterval(this.remainingDaysInterval);
    }

    // mise à jour chaque heure
    this.remainingDaysInterval = setInterval(() => {
      this.calculateRemainingDays();
    }, 1000 * 60 * 60);
  }

  getTimerStateClass(): string {
    if (this.remainingDays === 0) return 'timer-danger';
    if (this.remainingDays <= 3) return 'timer-warning';
    return 'timer-normal';
  }

  ngOnDestroy(): void {
    if (this.remainingDaysInterval) {
      clearInterval(this.remainingDaysInterval);
    }
  }
}
