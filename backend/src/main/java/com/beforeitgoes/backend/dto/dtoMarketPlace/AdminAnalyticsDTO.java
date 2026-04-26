package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class AdminAnalyticsDTO {

    private long totalUsers;
    private long totalClients;
    private long totalVendors;
    private long totalDeliveryMen;
    private long newUsersThisMonth;

    private long totalOrders;
    private long ordersThisMonth;
    private double totalRevenue;
    private double revenueThisMonth;

    private long totalOffers;
    private long activeOffers;

    private long totalDeliveries;
    private long deliveredSuccessfully;
    private long failedDeliveries;
    private double deliverySuccessRate;

    private double platformAverageRating;
    private long totalReviews;

    private List<TopVendorDTO> topVendors;

    @Data @Builder
    public static class TopVendorDTO {
        private Long vendorId;
        private String vendorName;
        private long orderCount;
        private double revenue;
        private Double averageRating;
    }
}
