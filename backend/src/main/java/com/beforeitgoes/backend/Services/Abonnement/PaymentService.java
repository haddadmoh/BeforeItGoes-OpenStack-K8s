package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionPlanRepository;
import com.beforeitgoes.backend.dto.Payment.PaymentResponse;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class PaymentService {

    private final SubscriptionPlanRepository subscriptionPlanRepository;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    public PaymentService(SubscriptionPlanRepository subscriptionPlanRepository) {
        this.subscriptionPlanRepository = subscriptionPlanRepository;
    }

    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeApiKey;
        System.out.println("Stripe API key initialisée");
    }

    // Méthode principale pour créer un PaymentIntent et renvoyer le DTO
    public PaymentResponse createPaymentIntent(Long planId) {
        // Récupère le plan depuis la base
        SubscriptionPlan plan = subscriptionPlanRepository.findById(planId)
                .orElseThrow(() -> new RuntimeException("Plan non trouvé avec l'ID: " + planId));

        BigDecimal price = plan.getPrice();
        long amount = price.multiply(new BigDecimal(100)).longValue(); // convertir en centimes

        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                .setAmount(amount)
                .setCurrency("eur")
                .setAutomaticPaymentMethods(
                        PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                                .setEnabled(true)
                                .build()
                )
                .build();

        try {
            PaymentIntent intent = PaymentIntent.create(params);

            // Transforme le PaymentIntent en DTO simple
            return new PaymentResponse(
                    intent.getId(),
                    intent.getClientSecret(),
                    intent.getAmount(),
                    intent.getCurrency()
            );
        } catch (StripeException e) {
            throw new RuntimeException("Erreur Stripe : " + e.getMessage(), e);
        }
    }
}