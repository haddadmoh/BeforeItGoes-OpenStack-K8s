import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ElementRef, ViewChild } from '@angular/core';
import { SubscriptionPlan, SubscriptionPlanService } from '../../core/services/subscription-plan.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { PaymentService } from '../../core/services/payment.service';
import { AuthService } from '../../core/services/auth.service';
import { loadStripe, Stripe, StripeCardElement } from '@stripe/stripe-js';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subscriptions.component.html',
  styleUrls: ['./subscriptions.component.scss'],
})
export class SubscriptionsComponent implements OnInit {

  private planService = inject(SubscriptionPlanService);
  private subscriptionService = inject(SubscriptionService);
  private paymentService = inject(PaymentService);
  private authService = inject(AuthService);

  plans: SubscriptionPlan[] = [];
  isLoading = true;
  buttonLoading = false;

  currentUserId: number | null = null;
  userHasActiveSubscription = false;

  private stripePromise: Promise<Stripe | null>;
  private card: StripeCardElement | null = null;
  cardReady = false;

  @ViewChild('cardElementContainer', { static: true })
  cardElementContainer!: ElementRef;

  constructor() {
    this.stripePromise = loadStripe('pk_test_51QyZf8GC5kHdZarF98pnk5wvi0Mnde4kvLjwLvk526pSpu2CI2RselI8Dxy0UbaPWJJmtaMJjK4T6AOevVosC8C900VJHKXZ6K');
  }

  ngOnInit(): void {
    this.currentUserId = this.authService.session()?.userId ?? null;

    this.planService.getAll().subscribe({
      next: async (data) => {
        this.plans = data.filter(p => p.status === 'ACTIVE');
        await this.initStripeCard();
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        alert("Erreur chargement plans");
      }
    });
  }

  private async initStripeCard() {
    const stripe = await this.stripePromise;
    if (!stripe) return;

    const elements = stripe.elements();
    this.card = elements.create('card');

    this.card.on('ready', () => {
      console.log('✅ Card prêt');
      this.cardReady = true;
    });

    this.card.mount(this.cardElementContainer.nativeElement);
  }

  async subscribe(plan: SubscriptionPlan) {

    if (!this.currentUserId || !this.authService.session()?.token) {
      alert("Connecte-toi !");
      return;
    }

    

    try {
      this.buttonLoading = true;

      // 🔹 1️⃣ Validation backend (userId déjà récupéré via JWT)
      this.subscriptionService.validateSubscription(plan.idSubscriptionPlan!)
        .subscribe({
          next: async (validation) => {
            if (!validation?.valid) {
              alert(validation?.message || "Vous avez déjà un abonnement actif !");
              this.buttonLoading = false;
              return;
            }

            // 🔹 2️⃣ Stripe Checkout Session
            const paymentIntent = await this.paymentService.createPaymentIntent(plan.idSubscriptionPlan!).toPromise();
            const stripe = await this.stripePromise;
            if (!stripe) throw new Error("Stripe non chargé");

            // 🔹 3️⃣ Redirection vers Stripe Checkout
            if (paymentIntent?.url) {
              window.location.href = paymentIntent.url;
            } else {
              alert("Erreur lors de la création du paiement");
              this.buttonLoading = false;
            }
          },
          error: (err) => {
            console.error(err);
            alert("Erreur de validation d'abonnement");
            this.buttonLoading = false;
          }
        });

    } catch (err: any) {
      console.error(err);
      alert("Erreur : " + err.message);
      this.buttonLoading = false;
    }
  }
}
