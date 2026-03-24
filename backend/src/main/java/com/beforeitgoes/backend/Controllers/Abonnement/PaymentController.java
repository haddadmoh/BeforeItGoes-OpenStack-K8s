package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Services.Abonnement.PaymentService;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.AllArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@AllArgsConstructor
@RequestMapping("/payments")
public class PaymentController {

    private final PaymentService paymentService;

    // 🔹 Créer Checkout Session
    @PostMapping("/create-checkout-session")
    public String createCheckoutSession(@RequestBody CheckoutRequest request) {
        User currentUser = getCurrentUserFromJWT();
        return paymentService.createCheckoutSession(currentUser, request.getPlanId());
    }

    // 🔹 Confirmer le checkout après succès Stripe
    @PostMapping("/confirm-checkout")
    public Subscription confirmCheckout(@RequestBody ConfirmCheckoutRequest request) {
        User currentUser = getCurrentUserFromJWT();
        return paymentService.createSubscriptionAfterCheckout(currentUser, request.getPlanId());
    }

    // 🔹 Utilitaire pour récupérer l’utilisateur connecté via JWT
    private User getCurrentUserFromJWT() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return ((CustomUserDetails) authentication.getPrincipal()).getUser();
    }

    // =========================================
    // 🔹 DTOs
    // =========================================
    public static class CheckoutRequest {
        private Long planId;
        public Long getPlanId() { return planId; }
        public void setPlanId(Long planId) { this.planId = planId; }
    }

    public static class ConfirmCheckoutRequest {
        private Long planId;
        public Long getPlanId() { return planId; }
        public void setPlanId(Long planId) { this.planId = planId; }
    }
}