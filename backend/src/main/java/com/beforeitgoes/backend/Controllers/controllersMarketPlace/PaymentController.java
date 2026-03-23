package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Payment;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.PaymentStatus;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.PaymentMethod;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.PaymentRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.EmailService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.PaymentService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.PaymentIntentResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.PaymentResponseDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService    paymentService;
    private final EmailService      emailService;
    private final PaymentRepository paymentRepository;

    // ── POST /api/payments/create-intent/{reservationId} ─
    @PostMapping("/create-intent/{reservationId}")
    public ResponseEntity<PaymentIntentResponseDTO> createPaymentIntent(
            @PathVariable Long reservationId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                paymentService.createPaymentIntent(reservationId, currentUser.getUsername())
        );
    }

    // ── PUT /api/payments/confirm-card/{reservationId} ───
    @PutMapping("/confirm-card/{reservationId}")
    public ResponseEntity<PaymentResponseDTO> confirmCardPayment(
            @PathVariable Long reservationId) {

        log.info("💳 Manual card payment confirmation for reservation #{}", reservationId);
        return ResponseEntity.ok(paymentService.confirmCardPaymentManually(reservationId));
    }

    // ✅ POST /api/payments/send-receipt/{reservationId} ──
    // Reçoit le PDF depuis Angular et l'envoie par email au client
    @PostMapping("/send-receipt/{reservationId}")
    public ResponseEntity<String> sendReceiptEmail(
            @PathVariable Long reservationId,
            @RequestParam("pdf") MultipartFile pdfFile) {

        try {
            // Récupérer le paiement
            Payment payment = paymentRepository.findByReservationId(reservationId)
                    .orElseThrow(() -> new RuntimeException("Payment not found"));

            // ✅ Vérifier que c'est bien un paiement CARD PAID
            if (payment.getPaymentMethod() != PaymentMethod.CARD
                    || payment.getPaymentStatus() != PaymentStatus.PAID) {
                return ResponseEntity.badRequest()
                        .body("Receipt email only sent for CARD PAID payments.");
            }

            String clientEmail = payment.getReservation().getUser().getEmail();
            String clientName  = payment.getReservation().getUser().getFullName();
            String offerTitle  = payment.getReservation().getOffer().getTitle();
            double amount      = payment.getReservation().getTotalPrice();
            byte[] pdfBytes    = pdfFile.getBytes();

            // ✅ Envoi asynchrone — ne bloque pas la réponse
            emailService.sendPaymentReceiptEmail(clientEmail, clientName, offerTitle, amount, pdfBytes);

            log.info("📧 Receipt email triggered for reservation #{} → {}", reservationId, clientEmail);
            return ResponseEntity.ok("Receipt email sent to " + clientEmail);

        } catch (Exception e) {
            log.error("❌ Failed to send receipt email for reservation #{}: {}",
                    reservationId, e.getMessage());
            return ResponseEntity.internalServerError()
                    .body("Failed to send receipt email: " + e.getMessage());
        }
    }

    // ── POST /api/payments/cash/{reservationId} ───────────
    @PostMapping("/cash/{reservationId}")
    public ResponseEntity<PaymentResponseDTO> createCashPayment(
            @PathVariable Long reservationId) {

        return ResponseEntity.ok(paymentService.createCashPayment(reservationId));
    }

    // ── GET /api/payments/reservation/{reservationId} ────
    @GetMapping("/reservation/{reservationId}")
    public ResponseEntity<PaymentResponseDTO> getPaymentByReservation(
            @PathVariable Long reservationId) {

        return ResponseEntity.ok(paymentService.getPaymentByReservationId(reservationId));
    }

    // ── POST /api/payments/webhook ────────────────────────
    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String sigHeader) {

        log.info("📩 Stripe webhook received");
        paymentService.handleStripeWebhook(payload, sigHeader);
        return ResponseEntity.ok("Webhook processed");
    }
}