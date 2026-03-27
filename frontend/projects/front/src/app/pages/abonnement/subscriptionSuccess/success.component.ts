import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SubscriptionService, Subscription } from '../../../core/services/subscription.service';
import { AuthService } from '../../../core/services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-success',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './success.component.html',
    styleUrls: ['./success.component.scss'], // corrigé

})
export class SuccessComponent implements OnInit {

  loading: boolean = true;
  error: boolean = false;
  subscription: Subscription | null = null;

  constructor(
    private route: ActivatedRoute,
    private subscriptionService: SubscriptionService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // 🔹 Récupérer planId depuis URL
    const planIdParam = this.route.snapshot.queryParamMap.get('planId');
    if (!planIdParam) {
      this.error = true;
      this.loading = false;
      console.error('PlanId manquant dans l’URL !');
      return;
    }

    const planId = +planIdParam;

    // 🔹 Vérifier token
    const session = this.authService.session();
    if (!session?.token) {
      console.error("Token manquant, reconnecte-toi !");
      this.error = true;
      this.loading = false;
      return;
    }

    // 🔹 Créer + récupérer subscription
    this.subscriptionService.createAfterCheckout(planId).subscribe({
      next: (response) => {
        console.log("Subscription créée :", response);
        this.subscription = response;
        this.loading = false;
      },
      error: (err) => {
        console.error("Erreur création abonnement :", err);
        this.error = true;
        this.loading = false;
      }
    });
  }

  // 🔹 Retour à l’accueil
  goHome(): void {
    this.router.navigate(['/subscriptions']);
  }
}
