package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DeliveryAnalyticsDTO {

    // ── Platform-wide ─────────────────────────────────────────────────────────
    private long  totalDeliveries;
    private long  deliveredCount;
    private long  failedCount;
    private long  delayedCount;
    private double successRatePercent;
    private double averageDeliveryMinutes;
    private long  availableDriversNow;

    // ── Per-driver leaderboard ────────────────────────────────────────────────
    private List<DriverPerformanceDTO> driverLeaderboard;

    @Data @Builder
    public static class DriverPerformanceDTO {
        private Long   driverId;
        private String driverName;
        private String onlineStatus;
        private long   totalDeliveries;
        private long   failedDeliveries;
        private double successRatePercent;
        private double averageDeliveryMinutes;
        private double rating;
        private long   activeDeliveries;
    }
}
