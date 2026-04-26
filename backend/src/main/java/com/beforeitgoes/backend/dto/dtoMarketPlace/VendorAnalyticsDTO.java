package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.VendorBadge;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class VendorAnalyticsDTO {

    private double totalRevenue;
    private double revenueThisMonth;
    private double revenueLastMonth;
    private double revenueGrowthPercent;

    private long totalOrders;
    private long ordersThisMonth;
    private long pendingOrders;
    private long confirmedOrders;
    private long collectedOrders;
    private long cancelledOrders;

    private long totalOffers;
    private long activeOffers;
    private long soldOutOffers;

    private double averageOrderValue;
    private double averageRating;
    private long totalReviews;

    private List<TopOfferDTO> topOffers;
    private List<RevenueByDayDTO> revenueByDay;

    @Data @Builder
    public static class TopOfferDTO {
        private Long offerId;
        private String title;
        private String imageUrl;
        private long orderCount;
        private double revenue;
        private Double averageRating;
        private Long reviewCount;
    }

    @Data @Builder
    public static class RevenueByDayDTO {
        private String date;
        private double revenue;
        private long orderCount;
    }

    // ── Records pour VendorAnalyticsService (from A) ─────────────────────────

    /** Vue résumée d'un vendor avec son badge et son taux de succès */
    public record VendorStatsDTO(
            Long        vendorId,
            String      vendorName,
            String      vendorEmail,
            double      successRate,
            VendorBadge badge
    ) {}

    /** Résultat de la mise à jour des badges (POST /api/admin/vendors/update-badges) */
    public record BadgeUpdateResultDTO(
            int    totalVendors,
            int    topVendors,
            int    normalVendors,
            int    lowPerformers,
            String message
    ) {}
}
