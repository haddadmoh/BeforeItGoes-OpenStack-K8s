import { Component, OnInit } from '@angular/core';
import { SubscriptionService, Subscription } from '../../../core/services/subscription.service';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-my-subscription',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-subscription.component.html',
  styleUrls: ['./my-subscription.component.scss'], // corrigé: styleUrls
})
export class MySubscriptionComponent implements OnInit {

  loading = true;
  error = false;
  subscription: Subscription | null = null;

  constructor(
    private subscriptionService: SubscriptionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    try {
      this.subscriptionService.getActiveSubscription().subscribe({
        next: (sub) => {
          if (!sub) {
            console.warn("Aucun abonnement actif trouvé");
            this.error = true;
          } else {
            this.subscription = sub;
          }
          this.loading = false;
        },
        error: (err) => {
          console.error("Erreur récupération abonnement :", err);
          this.error = true;
          this.loading = false;
        }
      });
    } catch (e) {
      console.error("Erreur interne :", e);
      this.error = true;
      this.loading = false;
    }
  }

  // 🔹 Méthode pour le bouton retour
  goBack(): void {
    this.router.navigate(['/subscriptions']);
  }
}
