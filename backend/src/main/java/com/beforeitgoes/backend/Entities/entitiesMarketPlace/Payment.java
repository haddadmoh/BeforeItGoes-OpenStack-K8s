package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── OneToOne avec Reservation ─────────────────────────
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reservation_id", nullable = false, unique = true)
    private Reservation reservation;

    // ── Montant ───────────────────────────────────────────
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    // ── Méthode de paiement ───────────────────────────────
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false)
    private PaymentMethod paymentMethod;

    // ── Statut du paiement ────────────────────────────────
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false)
    @Builder.Default
    private PaymentStatus paymentStatus = PaymentStatus.PENDING;

    // ── Stripe PaymentIntent ID ───────────────────────────
    @Column(name = "stripe_payment_intent_id", unique = true)
    private String stripePaymentIntentId;

    // ── Date de paiement effectif ─────────────────────────
    @Column(name = "payment_date")
    private LocalDateTime paymentDate;

    // ── Timestamps ────────────────────────────────────────
    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}