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
  buttonLoading = false;
  activeSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.loadActiveSubscription();
    this.loadPlans();
  }

  // 🔹 Charger l'abonnement actif de l'utilisateur
  private loadActiveSubscription(): void {
    const user = this.authService.session();
    if (!user?.userId) return;

    this.subscriptionService.getActiveSubscription().subscribe({
      next: (sub) => this.activeSubscription = sub,
      error: (err) => console.error("Erreur récupération abonnement actif:", err)
    });
  }

  // 🔹 Charger les plans disponibles
  private loadPlans(): void {
    this.planService.getAll().subscribe({
      next: (data) => {
        this.plans = data.filter(p => p.status === 'ACTIVE');
        this.isLoading = false;
      },
      error: () => {
        alert("Erreur chargement plans");
        this.isLoading = false;
      }
    });
  }

  // 🔹 Souscrire à un plan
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

    // 1️⃣ Validation du plan
    this.subscriptionService.validateSubscription(plan.idSubscriptionPlan!).subscribe({
      next: (validation) => {
        if (!validation.valid) {
          alert(validation.message);
          this.buttonLoading = false;
          return;
        }

        // 2️⃣ Créer la session Stripe Checkout
        this.subscriptionService.createCheckoutSession(plan.idSubscriptionPlan!).subscribe({
          next: (res) => {
            // 🔹 Redirection vers Stripe (après paiement réussi, backend POST createAfterCheckout)
            window.location.href = res.url;
          },
          error: () => {
            alert("Erreur paiement");
            this.buttonLoading = false;
          }
        });
      },
      error: () => {
        alert("Erreur validation");
        this.buttonLoading = false;
      }
    });
  }

  // 🔹 Navigation vers la page des abonnements
  goToSubscription(): void {
    this.router.navigate(['/my-subscription']);
  }

  // 🔹 Vérifier si l'abonnement expire bientôt
  isExpiringSoon(): boolean {
    if (!this.activeSubscription?.endDate) return false;

    const endDate = new Date(this.activeSubscription.endDate);
    const now = new Date();
    const diffDays = (endDate.getTime() - now.getTime()) / (1000 * 3600 * 24);

    return diffDays <= 3;
  }

  // 🔹 Vérifier si le plan est l'abonnement actuel
  isCurrentPlan(plan: SubscriptionPlan): boolean {
    if (!this.activeSubscription?.subscriptionPlan) return false;

    return this.activeSubscription.subscriptionPlan.idSubscriptionPlan === plan.idSubscriptionPlan;
  }
}
