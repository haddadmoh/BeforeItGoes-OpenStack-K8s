package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.dto.dtoMarketPlace.PaymentIntentResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.PaymentResponseDTO;

public interface PaymentService {

    PaymentIntentResponseDTO createPaymentIntent(Long reservationId, String userEmail);

    void handleStripeWebhook(String payload, String sigHeader);

    PaymentResponseDTO createCashPayment(Long reservationId);

    PaymentResponseDTO markCashPaymentAsPaid(Long reservationId);

    PaymentResponseDTO getPaymentByReservationId(Long reservationId);

    // ✅ Option 2 — marquer CARD comme PAID sans webhook
    PaymentResponseDTO confirmCardPaymentManually(Long reservationId);
}