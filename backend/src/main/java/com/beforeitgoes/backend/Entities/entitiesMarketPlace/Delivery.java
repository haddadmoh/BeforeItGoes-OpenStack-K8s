package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "deliveries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Delivery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reservation_id", nullable = false)
    private Reservation reservation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "livreur_id", nullable = false)
    private DeliveryMan livreur;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "VARCHAR(30)")
    @Builder.Default
    private DeliveryStatus status = DeliveryStatus.ASSIGNED;

    /** Distance from driver to client at assignment time */
    @Column
    private Double distanceKm;

    /** Stored at assignment time so progress % can be computed */
    @Column
    private Double initialDistanceKm;

    /** Calculated delivery fee (base + per-km + peak surcharge) */
    @Column
    private Double deliveryFee;

    /** Preparation time (minutes) copied from offer at assignment time */
    @Column
    private Integer preparationTimeMinutes;

    /** Zone this delivery belongs to — may be null if client is outside all zones */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "zone_id")
    private DeliveryZone zone;

    @Column
    private LocalDateTime estimatedDeliveryTime;

    @Column
    private LocalDateTime actualDeliveryTime;

    // ── Failure ────────────────────────────────────────────────────────────────

    @Enumerated(EnumType.STRING)
    @Column
    private FailedReason failedReason;

    /** Reference to delivery that replaced this one after reassignment */
    @Column(name = "reassigned_to_delivery_id")
    private Long reassignedToDeliveryId;

    /** Number of times this delivery has been auto-reassigned */
    @Builder.Default
    @Column(name = "reassignment_count", nullable = false, columnDefinition = "INT DEFAULT 0")
    private Integer reassignmentCount = 0;

    // ── Audit-trail timestamps ─────────────────────────────────────────────────

    /** When the driver explicitly accepted (or simulation first moved) */
    @Column
    private LocalDateTime acceptedAt;

    /** When the order was picked up from the vendor */
    @Column
    private LocalDateTime pickedUpAt;

    /** When the driver arrived at the client location */
    @Column
    private LocalDateTime arrivedAt;

    // ── SLA ───────────────────────────────────────────────────────────────────

    /** True once the delivery exceeded its SLA window */
    @Builder.Default
    @Column(name = "is_delayed", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private Boolean delayed = false;

    /** Timestamp at which the SLA was first breached */
    @Column
    private LocalDateTime slaBreachedAt;

    /** Maximum minutes allowed from assignment to delivery (set at creation) */
    @Column
    private Integer slaMaxMinutes;

    // ── Client rating ──────────────────────────────────────────────────────────

    /** 1–5 star rating from the client after delivery */
    @Column
    private Integer clientRating;

    @Column(columnDefinition = "TEXT")
    private String clientRatingComment;

    @Column
    private LocalDateTime ratedAt;

    // ── Lifecycle ──────────────────────────────────────────────────────────────

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
