package com.beforeitgoes.backend.dto.dtoMarketPlace;

import java.util.List;
import java.util.Map;

public class AdminOfferStatsDTO {

    // ──────────────────────────────────────────────
    // 1. KPI OVERVIEW
    // GET /api/admin/offers/stats/overview
    // ──────────────────────────────────────────────
    public record OverviewDTO(
            long totalOffers,
            long activeOffers,
            long expiredOffers,
            long soldOutOffers,
            long archivedOffers,
            double avgDiscount       // % moyen de réduction
    ) {}

    // ──────────────────────────────────────────────
    // 2. OFFERS BY STATUS — Donut Chart
    // GET /api/admin/offers/stats/by-status
    // ──────────────────────────────────────────────
    public record StatusCountDTO(
            String status,           // "ACTIVE" | "EXPIRED" | "SOLD_OUT" | "ARCHIVED"
            long   count
    ) {}

    // ──────────────────────────────────────────────
    // 3. OFFERS CREATED PER DAY — Bar Chart (30 jours)
    // GET /api/admin/offers/stats/daily
    // ──────────────────────────────────────────────
    public record DailyCountDTO(
            String date,             // "2026-04-01"
            long   count
    ) {}

    // ──────────────────────────────────────────────
    // 4. OFFERS BY CATEGORY — Horizontal Bar Chart
    // GET /api/admin/offers/stats/by-category
    // ──────────────────────────────────────────────
    public record CategoryCountDTO(
            String category,         // "BAKERY" | "PASTRY" | ...
            long   count
    ) {}

    // ──────────────────────────────────────────────
    // 5. STATUS TIMELINE — Line Chart (12 mois)
    // GET /api/admin/offers/stats/timeline
    // ──────────────────────────────────────────────
    public record TimelinePointDTO(
            String month,            // "2026-01"
            long   active,
            long   expired,
            long   soldOut,
            long   archived
    ) {}

    // ──────────────────────────────────────────────
    // 6. PRICE BY CATEGORY — Bar Chart
    // GET /api/admin/offers/stats/price-by-category
    // ──────────────────────────────────────────────
    public record PriceByCategoryDTO(
            String category,
            double avgOriginalPrice,
            double avgDiscountedPrice,
            double avgDiscountPercent
    ) {}

    // ──────────────────────────────────────────────
    // 7. SOLD OUT RATE — Radial Bar Chart
    // GET /api/admin/offers/stats/soldout-rate
    // ──────────────────────────────────────────────
    public record SoldOutRateDTO(
            long   totalResolved,    // SOLD_OUT + EXPIRED (offres terminées)
            long   soldOutCount,     // finies en SOLD_OUT
            long   expiredCount,     // finies en EXPIRED
            double soldOutRate       // % SOLD_OUT parmi les offres terminées
    ) {}
}