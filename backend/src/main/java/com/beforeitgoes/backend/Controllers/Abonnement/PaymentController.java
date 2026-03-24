package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Services.Abonnement.PaymentService;
import com.beforeitgoes.backend.dto.Payment.PaymentResponse;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@AllArgsConstructor
@RequestMapping("/payments")
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-payment-intent")
    public PaymentResponse createPaymentIntent(@RequestBody PaymentRequest request) {
        return paymentService.createPaymentIntent(request.getPlanId());
    }

    // Classe interne pour le corps POST
    public static class PaymentRequest {
        private Long planId;

        public Long getPlanId() {
            return planId;
        }

        public void setPlanId(Long planId) {
            this.planId = planId;
        }
    }
}