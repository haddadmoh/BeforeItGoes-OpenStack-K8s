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
  isLoadingRecommendation = false;
  buttonLoading = false;

  activeSubscription: Subscription | null = null;
  recommendedPlan: string | null = null;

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
        this.isLoadingSubscription = false;
      },
      error: (err) => {
        console.error("Erreur récupération abonnement actif:", err);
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
        console.log("PLANS BACKEND 👉", data);

        const now = new Date();

        // Mapper les plans pour inclure l'offre active si elle existe
        const mappedPlans: SubscriptionPlan[] = data.map(plan => {
          // Les offres sont déjà sérialisées côté backend dans plan.activeOffer
          // TS comprend que activeOffer est de type OfferDto | undefined
          return {
            ...plan
          } as SubscriptionPlan;
        });

        // Filtrer les plans actifs
        this.plans = mappedPlans.filter(p => p.status === 'ACTIVE');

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

  // 🔹 Vérifier si l'abonnement actif expire bientôt
  isExpiringSoon(): boolean {
    if (!this.activeSubscription?.endDate) return false;

    const endDate = new Date(this.activeSubscription.endDate);
    const now = new Date();
    const diffDays = (endDate.getTime() - now.getTime()) / (1000 * 3600 * 24);

    return diffDays <= 3;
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
}
