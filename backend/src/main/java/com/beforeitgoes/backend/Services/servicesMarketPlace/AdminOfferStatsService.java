package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.AdminOfferStatsDTO.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminOfferStatsService {

    private final OfferRepository offerRepository;

    // ──────────────────────────────────────────────
    // 1. KPI OVERVIEW
    // GET /api/admin/offers/stats/overview
    // ──────────────────────────────────────────────

    public OverviewDTO getOverview() {

        long total    = offerRepository.count();
        long active   = offerRepository.countByStatus(OfferStatus.ACTIVE);
        long expired  = offerRepository.countByStatus(OfferStatus.EXPIRED);
        long soldOut  = offerRepository.countByStatus(OfferStatus.SOLD_OUT);
        long archived = offerRepository.countByStatus(OfferStatus.ARCHIVED);

        Double avgDiscount = offerRepository.findAvgDiscountPercent();
        double avg = avgDiscount != null ? Math.round(avgDiscount * 10.0) / 10.0 : 0.0;

        log.info("📊 Admin KPI — total: {}, active: {}, expired: {}, soldOut: {}, archived: {}, avgDiscount: {}%",
                total, active, expired, soldOut, archived, avg);

        return new OverviewDTO(total, active, expired, soldOut, archived, avg);
    }

    // ──────────────────────────────────────────────
    // 2. OFFERS BY STATUS — Donut Chart
    // GET /api/admin/offers/stats/by-status
    // ──────────────────────────────────────────────

    public List<StatusCountDTO> getByStatus() {

        return offerRepository.countGroupedByStatus()
                .stream()
                .map(row -> new StatusCountDTO(
                        row[0].toString(),       // status enum → String
                        ((Number) row[1]).longValue()
                ))
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // 3. OFFERS CREATED PER DAY — Bar Chart 30 jours
    // GET /api/admin/offers/stats/daily
    // ──────────────────────────────────────────────

    public List<DailyCountDTO> getDailyCreated() {

        LocalDateTime from = LocalDateTime.now().minusDays(30);
        List<Object[]> rows = offerRepository.countOffersCreatedPerDay(from);

        // Construire une map date → count pour combler les jours sans offres
        Map<String, Long> countByDate = rows.stream()
                .collect(Collectors.toMap(
                        row -> row[0].toString(),
                        row -> ((Number) row[1]).longValue()
                ));

        // Générer les 30 derniers jours pour ne pas avoir de trous
        List<DailyCountDTO> result = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");

        for (int i = 29; i >= 0; i--) {
            String date = LocalDateTime.now().minusDays(i).format(fmt);
            result.add(new DailyCountDTO(date, countByDate.getOrDefault(date, 0L)));
        }

        return result;
    }

    // ──────────────────────────────────────────────
    // 4. OFFERS BY CATEGORY — Horizontal Bar Chart
    // GET /api/admin/offers/stats/by-category
    // ──────────────────────────────────────────────

    public List<CategoryCountDTO> getByCategory() {

        return offerRepository.countGroupedByCategory()
                .stream()
                .map(row -> new CategoryCountDTO(
                        row[0].toString(),
                        ((Number) row[1]).longValue()
                ))
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // 5. STATUS TIMELINE — Line Chart 12 mois
    // GET /api/admin/offers/stats/timeline
    // ──────────────────────────────────────────────

    public List<TimelinePointDTO> getTimeline() {

        LocalDateTime from = LocalDateTime.now().minusMonths(12);
        List<Object[]> rows = offerRepository.countGroupedByMonthAndStatus(from);

        // Regrouper par mois → { mois → { status → count } }
        Map<String, Map<String, Long>> byMonth = new LinkedHashMap<>();

        for (Object[] row : rows) {
            String month  = row[0].toString();
            String status = row[1].toString();
            long   count  = ((Number) row[2]).longValue();

            byMonth
                    .computeIfAbsent(month, k -> new LinkedHashMap<>())
                    .put(status, count);
        }

        // Générer les 12 derniers mois pour ne pas avoir de trous
        List<TimelinePointDTO> result = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM");

        for (int i = 11; i >= 0; i--) {
            String month = LocalDateTime.now().minusMonths(i).format(fmt);
            Map<String, Long> statusMap = byMonth.getOrDefault(month, Collections.emptyMap());

            result.add(new TimelinePointDTO(
                    month,
                    statusMap.getOrDefault("ACTIVE",   0L),
                    statusMap.getOrDefault("EXPIRED",  0L),
                    statusMap.getOrDefault("SOLD_OUT", 0L),
                    statusMap.getOrDefault("ARCHIVED", 0L)
            ));
        }

        return result;
    }

    // ──────────────────────────────────────────────
    // 6. PRICE BY CATEGORY — Bar Chart
    // GET /api/admin/offers/stats/price-by-category
    // ──────────────────────────────────────────────

    public List<PriceByCategoryDTO> getPriceByCategory() {

        return offerRepository.findAvgPriceByCategory()
                .stream()
                .map(row -> {
                    double avgOriginal   = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
                    double avgDiscounted = row[2] != null ? ((Number) row[2]).doubleValue() : 0.0;
                    double avgDiscount   = row[3] != null ? ((Number) row[3]).doubleValue() : 0.0;

                    return new PriceByCategoryDTO(
                            row[0].toString(),
                            Math.round(avgOriginal   * 100.0) / 100.0,
                            Math.round(avgDiscounted * 100.0) / 100.0,
                            Math.round(avgDiscount   * 10.0)  / 10.0
                    );
                })
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // 7. SOLD OUT RATE — Radial Bar Chart
    // GET /api/admin/offers/stats/soldout-rate
    // ──────────────────────────────────────────────

    public SoldOutRateDTO getSoldOutRate() {

        // ✅ La query retourne List<Object[]> — prendre le premier élément
        List<Object[]> results = offerRepository.findSoldOutVsExpiredCount();

        if (results == null || results.isEmpty()) {
            return new SoldOutRateDTO(0L, 0L, 0L, 0.0);
        }

        Object[] row = results.get(0); // ✅ premier (et unique) résultat

        long soldOutCount = row[0] != null ? ((Number) row[0]).longValue() : 0L;
        long expiredCount = row[1] != null ? ((Number) row[1]).longValue() : 0L;
        long total        = soldOutCount + expiredCount;

        double rate = total > 0
                ? Math.round((double) soldOutCount / total * 100.0 * 10.0) / 10.0
                : 0.0;

        return new SoldOutRateDTO(total, soldOutCount, expiredCount, rate);
    }
}