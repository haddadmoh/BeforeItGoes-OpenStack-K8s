import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { SubscriptionPlan, SubscriptionPlanService } from '../../core/services/subscription-plan.service';
import { SubscriptionService, Subscription } from '../../core/services/subscription.service';
import { AuthService } from '../../core/services/auth.service';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './subscriptions.component.html',
  styleUrls: ['./subscriptions.component.scss'], // corrigé
})
export class SubscriptionsComponent implements OnInit {

  private planService = inject(SubscriptionPlanService);
  private subscriptionService = inject(SubscriptionService);
  private authService = inject(AuthService);
  private router = inject(Router);

  plans: SubscriptionPlan[] = [];
  isLoading = true;
  buttonLoading = false;
  activeSubscription: Subscription | null = null; // abonnement actif du user

  ngOnInit(): void {
    // 🔹 1️⃣ Récupération de l’abonnement actif
    this.subscriptionService.getActiveSubscription().subscribe({
      next: (sub) => this.activeSubscription = sub,
      error: (err) => console.error("Erreur récupération abonnement actif:", err)
    });

    // 🔹 2️⃣ Récupération des plans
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

  subscribe(plan: SubscriptionPlan) {
    if (!this.authService.session()?.token) {
      alert("Connecte-toi !");
      return;
    }

    // 🔹 Si un abonnement actif existe
    if (this.activeSubscription) {
      alert("Vous avez déjà un abonnement actif. Vous ne pouvez pas souscrire à un nouveau plan.");
      return;
    }

    this.buttonLoading = true;

    // 🔹 1️⃣ Validation
    this.subscriptionService.validateSubscription(plan.idSubscriptionPlan!)
      .subscribe({
        next: (validation) => {
          if (!validation.valid) {
            alert(validation.message);
            this.buttonLoading = false;
            return;
          }

          // 🔹 2️⃣ Stripe Checkout
          this.subscriptionService.createCheckoutSession(plan.idSubscriptionPlan!)
            .subscribe({
              next: (res) => window.location.href = res.url,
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

  // 🔹 Bouton pour aller à la page de l’abonnement actif
  goToSubscription() {
    this.router.navigate(['/my-subscription']);
  }
}
