package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.PaymentRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReservationRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.PaymentService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.PaymentIntentResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.PaymentResponseDTO;
import com.stripe.Stripe;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository     paymentRepository;
    private final ReservationRepository reservationRepository;

    @Value("${stripe.secret-key}")
    private String stripeSecretKey;

    @Value("${stripe.webhook-secret}")
    private String stripeWebhookSecret;

    @Value("${stripe.currency:eur}")
    private String currency;

    // ── ✅ Créer un PaymentIntent Stripe (CARD) ──────────

    @Override
    public PaymentIntentResponseDTO createPaymentIntent(Long reservationId, String userEmail) {

        Reservation reservation = findReservationOrThrow(reservationId);

        if (!reservation.getUser().getEmail().equals(userEmail)) {
            throw new UnauthorizedRoleException("You can only pay for your own reservations.");
        }

        if (reservation.getStatus() != ReservationStatus.PENDING
                && reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException(
                    "Cannot create payment for reservation with status: " + reservation.getStatus());
        }

        try {
            Stripe.apiKey = stripeSecretKey;

            double totalPrice    = reservation.getTotalPrice();
            long   amountInCents = Math.round(totalPrice * 100);

            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(amountInCents)
                    .setCurrency(currency)
                    .putMetadata("reservationId", reservationId.toString())
                    .putMetadata("userEmail", userEmail)
                    .build();

            PaymentIntent paymentIntent = PaymentIntent.create(params);

            BigDecimal amount = BigDecimal.valueOf(totalPrice);

            Payment payment = paymentRepository.findByReservationId(reservationId)
                    .orElse(Payment.builder()
                            .reservation(reservation)
                            .amount(amount)
                            .paymentMethod(PaymentMethod.CARD)
                            .paymentStatus(PaymentStatus.PENDING)
                            .build());

            payment.setStripePaymentIntentId(paymentIntent.getId());
            paymentRepository.save(payment);

            log.info("💳 PaymentIntent created for reservation #{} — PI: {}",
                    reservationId, paymentIntent.getId());

            return PaymentIntentResponseDTO.builder()
                    .clientSecret(paymentIntent.getClientSecret())
                    .paymentIntentId(paymentIntent.getId())
                    .amount(amount)
                    .currency(currency)
                    .reservationId(reservationId)
                    .build();

        } catch (Exception e) {
            log.error("❌ Failed to create PaymentIntent for reservation #{}: {}",
                    reservationId, e.getMessage());
            throw new RuntimeException("Failed to create payment intent: " + e.getMessage());
        }
    }

    // ── ✅ Option 2 — Confirmer CARD manuellement sans webhook ──

    @Override
    public PaymentResponseDTO confirmCardPaymentManually(Long reservationId) {

        Payment payment = paymentRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found for reservation: " + reservationId));

        // Marquer le paiement CARD comme PAID
        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setPaymentDate(LocalDateTime.now());
        paymentRepository.save(payment);

        // Mettre à jour la réservation en CONFIRMED si encore PENDING
        Reservation reservation = payment.getReservation();
        if (reservation.getStatus() == ReservationStatus.PENDING) {
            reservation.setStatus(ReservationStatus.CONFIRMED);
            reservationRepository.save(reservation);
            log.info("✅ Reservation #{} confirmed after manual card payment confirmation",
                    reservationId);
        }

        log.info("💳 Card payment manually confirmed as PAID for reservation #{}", reservationId);
        return mapToDTO(payment);
    }

    // ── ✅ Webhook Stripe — payment_intent.succeeded ─────

    @Override
    public void handleStripeWebhook(String payload, String sigHeader) {
        Event event;

        try {
            event = Webhook.constructEvent(payload, sigHeader, stripeWebhookSecret);
        } catch (SignatureVerificationException e) {
            log.error("❌ Invalid Stripe webhook signature: {}", e.getMessage());
            throw new RuntimeException("Invalid webhook signature");
        }

        log.info("📩 Stripe webhook received: {}", event.getType());

        if ("payment_intent.succeeded".equals(event.getType())) {
            PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
                    .getObject()
                    .orElseThrow(() -> new RuntimeException("Failed to deserialize PaymentIntent"));

            String paymentIntentId = paymentIntent.getId();

            Payment payment = paymentRepository.findByStripePaymentIntentId(paymentIntentId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Payment not found for PaymentIntent: " + paymentIntentId));

            payment.setPaymentStatus(PaymentStatus.PAID);
            payment.setPaymentDate(LocalDateTime.now());
            paymentRepository.save(payment);

            Reservation reservation = payment.getReservation();
            if (reservation.getStatus() == ReservationStatus.PENDING) {
                reservation.setStatus(ReservationStatus.CONFIRMED);
                reservationRepository.save(reservation);
                log.info("✅ Reservation #{} auto-confirmed after payment", reservation.getId());
            }

            log.info("✅ Payment PAID for reservation #{} — PI: {}",
                    reservation.getId(), paymentIntentId);
        }

        if ("payment_intent.payment_failed".equals(event.getType())) {
            PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
                    .getObject()
                    .orElseThrow(() -> new RuntimeException("Failed to deserialize PaymentIntent"));

            paymentRepository.findByStripePaymentIntentId(paymentIntent.getId())
                    .ifPresent(payment -> {
                        payment.setPaymentStatus(PaymentStatus.FAILED);
                        paymentRepository.save(payment);
                        log.warn("❌ Payment FAILED for PI: {}", paymentIntent.getId());
                    });
        }
    }

    // ── ✅ Créer un paiement CASH ─────────────────────────

    @Override
    public PaymentResponseDTO createCashPayment(Long reservationId) {
        Reservation reservation = findReservationOrThrow(reservationId);

        if (paymentRepository.existsByReservationId(reservationId)) {
            return mapToDTO(paymentRepository.findByReservationId(reservationId).get());
        }

        BigDecimal amount = BigDecimal.valueOf(reservation.getTotalPrice());

        Payment payment = Payment.builder()
                .reservation(reservation)
                .amount(amount)
                .paymentMethod(PaymentMethod.CASH)
                .paymentStatus(PaymentStatus.PENDING)
                .build();

        Payment saved = paymentRepository.save(payment);
        log.info("💵 Cash payment created for reservation #{}", reservationId);
        return mapToDTO(saved);
    }

    // ── ✅ Marquer CASH comme PAID (quand COLLECTED) ──────

    @Override
    public PaymentResponseDTO markCashPaymentAsPaid(Long reservationId) {
        Payment payment = paymentRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found for reservation: " + reservationId));

        if (payment.getPaymentMethod() != PaymentMethod.CASH) {
            throw new IllegalStateException("Only CASH payments can be manually marked as PAID");
        }

        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setPaymentDate(LocalDateTime.now());
        Payment saved = paymentRepository.save(payment);

        log.info("✅ Cash payment PAID for reservation #{}", reservationId);
        return mapToDTO(saved);
    }

    // ── ✅ Lecture ─────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public PaymentResponseDTO getPaymentByReservationId(Long reservationId) {
        Payment payment = paymentRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found for reservation: " + reservationId));
        return mapToDTO(payment);
    }

    // ── Helpers ───────────────────────────────────────────

    private Reservation findReservationOrThrow(Long reservationId) {
        return reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found with id: " + reservationId));
    }

    private PaymentResponseDTO mapToDTO(Payment p) {
        return PaymentResponseDTO.builder()
                .id(p.getId())
                .reservationId(p.getReservation().getId())
                .amount(p.getAmount())
                .paymentMethod(p.getPaymentMethod())
                .paymentStatus(p.getPaymentStatus())
                .stripePaymentIntentId(p.getStripePaymentIntentId())
                .paymentDate(p.getPaymentDate())
                .createdAt(p.getCreatedAt())
                .build();
    }
}