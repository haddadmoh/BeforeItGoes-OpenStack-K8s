package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.VendorBadge;

public class VendorAnalyticsDTO {

    // ──────────────────────────────────────────────
    // GET /api/admin/vendors/top
    // Données lues directement depuis users.badge + users.success_rate
    // ──────────────────────────────────────────────
    public record VendorStatsDTO(
            Long        vendorId,
            String      vendorName,
            String      vendorEmail,
            double      successRate,   // lu depuis users.success_rate
            VendorBadge badge          // lu depuis users.badge
    ) {}

    // ──────────────────────────────────────────────
    // POST /api/admin/vendors/update-badges — résumé
    // ──────────────────────────────────────────────
    public record BadgeUpdateResultDTO(
            int    totalVendors,
            int    topVendors,
            int    normalVendors,
            int    lowPerformers,
            String message
    ) {}
}