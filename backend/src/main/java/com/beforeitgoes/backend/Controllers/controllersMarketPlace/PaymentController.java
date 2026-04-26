package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Payment;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.PaymentStatus;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.PaymentMethod;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.PaymentRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.EmailService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.PaymentService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.ReservationService;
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

    private final PaymentService     paymentService;
    private final ReservationService reservationService;
    private final EmailService       emailService;
    private final PaymentRepository  paymentRepository;

    // ── POST /api/payments/create-intent/{reservationId} ─────────────────────
    // Already secured: PaymentServiceImpl validates ownership via userEmail.
    @PostMapping("/create-intent/{reservationId}")
    public ResponseEntity<PaymentIntentResponseDTO> createPaymentIntent(
            @PathVariable Long reservationId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                paymentService.createPaymentIntent(reservationId, currentUser.getUsername()));
    }

    // ── PUT /api/payments/confirm-card/{reservationId} ────────────────────────
    // Ownership check added: only the reservation owner can confirm their payment.
    @PutMapping("/confirm-card/{reservationId}")
    public ResponseEntity<PaymentResponseDTO> confirmCardPayment(
            @PathVariable Long reservationId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        reservationService.assertReservationOwnership(reservationId, currentUser.getUsername());
        log.info("💳 Card payment confirmation for reservation #{} by {}",
                reservationId, currentUser.getUsername());
        return ResponseEntity.ok(paymentService.confirmCardPaymentManually(reservationId));
    }

    // ── POST /api/payments/cash/{reservationId} ───────────────────────────────
    // Ownership check added: only the reservation owner can register a cash payment.
    @PostMapping("/cash/{reservationId}")
    public ResponseEntity<PaymentResponseDTO> createCashPayment(
            @PathVariable Long reservationId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        reservationService.assertReservationOwnership(reservationId, currentUser.getUsername());
        return ResponseEntity.ok(paymentService.createCashPayment(reservationId));
    }

    // ── GET /api/payments/reservation/{reservationId} ─────────────────────────
    // Ownership check added: only the reservation owner can read their payment.
    @GetMapping("/reservation/{reservationId}")
    public ResponseEntity<PaymentResponseDTO> getPaymentByReservation(
            @PathVariable Long reservationId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        reservationService.assertReservationOwnership(reservationId, currentUser.getUsername());
        return ResponseEntity.ok(paymentService.getPaymentByReservationId(reservationId));
    }

    // ── POST /api/payments/send-receipt/{reservationId} ──────────────────────
    // Ownership check added: only the reservation owner can request their receipt.
    @PostMapping("/send-receipt/{reservationId}")
    public ResponseEntity<String> sendReceiptEmail(
            @PathVariable Long reservationId,
            @RequestParam("pdf") MultipartFile pdfFile,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        reservationService.assertReservationOwnership(reservationId, currentUser.getUsername());

        try {
            Payment payment = paymentRepository.findByReservationId(reservationId)
                    .orElseThrow(() -> new RuntimeException("Payment not found"));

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

            emailService.sendPaymentReceiptEmail(clientEmail, clientName, offerTitle, amount, pdfBytes);

            log.info("📧 Receipt email triggered for reservation #{} → {}",
                    reservationId, clientEmail);
            return ResponseEntity.ok("Receipt email sent to " + clientEmail);

        } catch (Exception e) {
            log.error("❌ Failed to send receipt email for reservation #{}: {}",
                    reservationId, e.getMessage());
            return ResponseEntity.internalServerError()
                    .body("Failed to send receipt email: " + e.getMessage());
        }
    }

    // ── POST /api/payments/webhook ────────────────────────────────────────────
    // Webhook is called by Stripe, not by users — no ownership check needed.
    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String sigHeader) {

        log.info("📩 Stripe webhook received");
        paymentService.handleStripeWebhook(payload, sigHeader);
        return ResponseEntity.ok("Webhook processed");
    }
}
