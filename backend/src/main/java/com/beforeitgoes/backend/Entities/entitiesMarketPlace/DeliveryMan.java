package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "delivery_men")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryMan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "VARCHAR(255) DEFAULT ''")
    private String fullName;

    @Column(unique = true)
    private String phone;

    @Column
    private Double latitude;

    @Column
    private Double longitude;

    // ── Availability state machine ─────────────────────────────────────────────
    //  available=true  + onlineStatus=AVAILABLE  → eligible for assignment
    //  available=false + onlineStatus=ON_DELIVERY → currently delivering
    //  onlineStatus=OFFLINE                       → NOT eligible (driver disconnected)
    //  onlineStatus=PAUSED                        → NOT eligible (temporary break)

    @Builder.Default
    @Column(nullable = false, columnDefinition = "TINYINT(1) DEFAULT 1")
    private Boolean available = true;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(nullable = false, columnDefinition = "VARCHAR(20) DEFAULT 'AVAILABLE'")
    private DeliveryManStatus onlineStatus = DeliveryManStatus.AVAILABLE;

    /** When the driver last went online */
    @Column
    private LocalDateTime lastOnlineAt;

    /** When the driver last went offline */
    @Column
    private LocalDateTime lastOfflineAt;

    // ── Performance ───────────────────────────────────────────────────────────

    @Builder.Default
    @Column(nullable = false, columnDefinition = "DOUBLE DEFAULT 5.0")
    private Double rating = 5.0;

    @Builder.Default
    @Column(name = "total_deliveries", nullable = false, columnDefinition = "INT DEFAULT 0")
    private Integer totalDeliveries = 0;

    @Builder.Default
    @Column(name = "total_failed_deliveries", nullable = false, columnDefinition = "INT DEFAULT 0")
    private Integer totalFailedDeliveries = 0;

    /** Cumulative delivery time in minutes — used for average calculation */
    @Builder.Default
    @Column(name = "cumulative_delivery_minutes", nullable = false, columnDefinition = "BIGINT DEFAULT 0")
    private Long cumulativeDeliveryMinutes = 0L;

    /** Delivery zone this driver operates in — null means unrestricted */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "zone_id")
    private DeliveryZone zone;

    // ── Computed helpers (not persisted) ──────────────────────────────────────

    public boolean isEligibleForAssignment() {
        return Boolean.TRUE.equals(this.available)
            && this.onlineStatus == DeliveryManStatus.AVAILABLE
            && this.latitude  != null
            && this.longitude != null;
    }

    public double successRate() {
        int total = (totalDeliveries != null ? totalDeliveries : 0)
                  + (totalFailedDeliveries != null ? totalFailedDeliveries : 0);
        if (total == 0) return 100.0;
        return (double)(totalDeliveries != null ? totalDeliveries : 0) / total * 100.0;
    }

    public double averageDeliveryMinutes() {
        int done = totalDeliveries != null ? totalDeliveries : 0;
        if (done == 0) return 0.0;
        return (double)(cumulativeDeliveryMinutes != null ? cumulativeDeliveryMinutes : 0L) / done;
    }
}
