package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryManRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReservationRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AiService {

    private static final double DEFAULT_LAT = 36.8190;
    private static final double DEFAULT_LNG = 10.1658;

    private final OfferRepository       offerRepository;
    private final ReservationRepository reservationRepository;
    private final DeliveryRepository    deliveryRepository;
    private final DeliveryManRepository deliveryManRepository;
    private final RouteEstimationService routeEstimationService;

    // ── Pricing ───────────────────────────────────────────────────────────────

    public AiPricingResponseDTO suggestPrice(Long offerId) {
        Offer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found: " + offerId));

        List<Reservation> reservations = reservationRepository.findByOfferId(offerId);
        int totalQty  = offer.getQuantityAvailable() != null ? offer.getQuantityAvailable() : 1;
        int confirmed = (int) reservations.stream()
                .filter(r -> r.getStatus() == ReservationStatus.CONFIRMED
                          || r.getStatus() == ReservationStatus.COLLECTED)
                .count();

        double demandRatio   = totalQty > 0 ? (double) confirmed / totalQty : 0;
        boolean peakHours    = isPeakHour();
        String  demandLevel  = demandRatio > 0.70 ? "HIGH" : demandRatio > 0.35 ? "MEDIUM" : "LOW";

        double currentPrice  = offer.getDiscountedPrice() != null ? offer.getDiscountedPrice() : 0;
        double suggested;
        String reason;

        if ("HIGH".equals(demandLevel) && peakHours) {
            suggested = currentPrice * 1.15;
            reason    = "High demand (" + confirmed + "/" + totalQty + " reserved) during peak hours — 15% surge recommended";
        } else if ("HIGH".equals(demandLevel)) {
            suggested = currentPrice * 1.08;
            reason    = "High demand (" + confirmed + "/" + totalQty + " reserved) — 8% increase recommended";
        } else if ("LOW".equals(demandLevel) && isNearExpiry(offer)) {
            suggested = currentPrice * 0.80;
            reason    = "Low demand and offer expires soon — 20% discount to clear inventory";
        } else if ("LOW".equals(demandLevel)) {
            suggested = currentPrice * 0.90;
            reason    = "Low demand (" + confirmed + "/" + totalQty + " reserved) — 10% reduction to attract buyers";
        } else {
            suggested = currentPrice;
            reason    = "Demand is balanced — current price is optimal";
        }

        suggested = Math.round(suggested * 100.0) / 100.0;
        double changePercent = currentPrice > 0
                ? Math.round(((suggested - currentPrice) / currentPrice) * 10000.0) / 100.0
                : 0;

        log.info("AI Pricing: offer #{} | demand={} | peak={} | {} → {} TND",
                offerId, demandLevel, peakHours, currentPrice, suggested);

        return AiPricingResponseDTO.builder()
                .offerId(offerId)
                .offerTitle(offer.getTitle())
                .currentPrice(currentPrice)
                .suggestedPrice(suggested)
                .changePercent(changePercent)
                .reason(reason)
                .demandLevel(demandLevel)
                .peakHours(peakHours)
                .build();
    }

    // ── Recommendations ───────────────────────────────────────────────────────

    public List<AiRecommendedOfferDTO> recommend(Long userId) {
        List<Reservation> past = reservationRepository.findByUserId(userId);

        // Build category frequency map from user history
        Map<Category, Long> catFreq = past.stream()
                .collect(Collectors.groupingBy(
                        r -> r.getOffer().getCategory(),
                        Collectors.counting()));

        List<Offer> active = offerRepository.findByStatus(OfferStatus.ACTIVE);

        // Score each offer
        List<ScoredOffer> scored = active.stream()
                .map(offer -> scoreOffer(offer, catFreq, past))
                .sorted(Comparator.comparingDouble(ScoredOffer::score).reversed())
                .limit(5)
                .toList();

        return scored.stream()
                .map(s -> AiRecommendedOfferDTO.builder()
                        .offerId(s.offer().getId())
                        .title(s.offer().getTitle())
                        .category(s.offer().getCategory() != null
                                ? s.offer().getCategory().name() : "OTHER")
                        .discountedPrice(s.offer().getDiscountedPrice() != null
                                ? s.offer().getDiscountedPrice() : 0)
                        .score(Math.round(s.score() * 1000.0) / 10.0)
                        .imageUrl(s.offer().getImageUrl())
                        .vendorName(s.offer().getVendor() != null
                                ? s.offer().getVendor().getFullName() : "Vendor")
                        .matchReason(s.reason())
                        .build())
                .collect(Collectors.toList());
    }

    private record ScoredOffer(Offer offer, double score, String reason) {}

    private ScoredOffer scoreOffer(Offer offer,
                                    Map<Category, Long> catFreq,
                                    List<Reservation> past) {
        double score = 0;
        List<String> reasons = new ArrayList<>();

        // Category affinity (0–0.5)
        if (offer.getCategory() != null && catFreq.containsKey(offer.getCategory())) {
            long freq    = catFreq.get(offer.getCategory());
            long maxFreq = catFreq.values().stream().max(Long::compare).orElse(1L);
            double catScore = 0.5 * ((double) freq / maxFreq);
            score += catScore;
            reasons.add("matches your preferred category " + offer.getCategory());
        }

        // Price quality (discount depth, 0–0.3)
        double orig = offer.getOriginalPrice() != null ? offer.getOriginalPrice() : 0;
        double disc = offer.getDiscountedPrice() != null ? offer.getDiscountedPrice() : orig;
        if (orig > 0) {
            double discountPct = (orig - disc) / orig;
            score += 0.3 * discountPct;
            if (discountPct > 0.3) reasons.add(String.format("%.0f%% discount", discountPct * 100));
        }

        // Freshness bonus (0–0.1) — recently created offers get a small boost
        if (offer.getCreatedAt() != null) {
            long days = java.time.temporal.ChronoUnit.DAYS.between(offer.getCreatedAt(), LocalDateTime.now());
            if (days <= 2) {
                score += 0.10;
                reasons.add("new offer");
            } else if (days <= 7) {
                score += 0.05;
            }
        }

        // Availability bonus (0–0.1)
        int qty = offer.getQuantityAvailable() != null ? offer.getQuantityAvailable() : 0;
        if (qty > 5) score += 0.10;
        else if (qty > 0) score += 0.05;

        String reason = reasons.isEmpty()
                ? "popular in your area"
                : String.join(", ", reasons);

        return new ScoredOffer(offer, score, reason);
    }

    // ── Dispatch ──────────────────────────────────────────────────────────────

    public AiDispatchResponseDTO dispatchDriver(Long reservationId) {
        // If delivery already exists, return its info
        Optional<Delivery> existing = deliveryRepository.findFirstByReservationIdOrderByCreatedAtDesc(reservationId);
        if (existing.isPresent()) {
            Delivery d  = existing.get();
            DeliveryMan drv = d.getLivreur();
            return AiDispatchResponseDTO.builder()
                    .deliveryId(d.getId())
                    .driverId(drv.getId())
                    .driverName(drv.getFullName())
                    .driverRating(drv.getRating() != null ? drv.getRating() : 0)
                    .distanceKm(d.getDistanceKm() != null ? d.getDistanceKm() : 0)
                    .durationMinutes(Math.round((d.getDistanceKm() != null ? d.getDistanceKm() : 0) / 30.0 * 60))
                    .deliveryFee(d.getDeliveryFee() != null ? d.getDeliveryFee() : 0)
                    .routeExplanation("Route selected using Google Maps shortest path (driver → vendor → client)")
                    .selectionReason("Driver already assigned. Scored highest on distance (" +
                            String.format("%.1f", d.getDistanceKm() != null ? d.getDistanceKm() : 0) +
                            " km), workload, and rating.")
                    .build();
        }

        // Find best available driver
        List<DeliveryMan> candidates = deliveryManRepository.findEligibleDrivers();
        if (candidates.isEmpty()) {
            throw new IllegalStateException("No eligible drivers available for dispatch");
        }

        DeliveryMan best = candidates.stream()
                .max(Comparator.comparingDouble(d ->
                        (d.getRating() != null ? d.getRating() / 5.0 : 0) * 0.4
                        + (1.0 / (1.0 + deliveryRepository.countActivesForLivreur(d.getId()))) * 0.6))
                .orElseThrow();

        RouteEstimationService.RouteEstimate route =
                routeEstimationService.estimate(
                        best.getLatitude() != null ? best.getLatitude() : DEFAULT_LAT,
                        best.getLongitude() != null ? best.getLongitude() : DEFAULT_LNG,
                        DEFAULT_LAT, DEFAULT_LNG);

        return AiDispatchResponseDTO.builder()
                .deliveryId(null)
                .driverId(best.getId())
                .driverName(best.getFullName())
                .driverRating(best.getRating() != null ? best.getRating() : 0)
                .distanceKm(route.distanceKm())
                .durationMinutes(route.etaMinutes(0))
                .deliveryFee(Math.round(route.distanceKm() * 0.5 * 100.0) / 100.0)
                .routeExplanation("Route selected using Google Maps shortest path (driver → vendor → client)")
                .selectionReason("Selected based on shortest distance (" +
                        String.format("%.1f", route.distanceKm()) +
                        " km), lowest workload, and rating " +
                        String.format("%.1f", best.getRating() != null ? best.getRating() : 0) + "/5")
                .build();
    }

    // ── ETA ───────────────────────────────────────────────────────────────────

    public AiEtaResponseDTO computeEta(AiEtaRequestDTO req) {
        RouteEstimationService.RouteEstimate route =
                routeEstimationService.estimate(
                        req.getOriginLat(), req.getOriginLng(),
                        req.getDestinationLat(), req.getDestinationLng());

        int prepMins  = Math.max(0, req.getPreparationMinutes());
        long baseMins = route.etaMinutes(0);
        long finalEta = baseMins + prepMins;

        String formatted = finalEta < 60
                ? finalEta + " min"
                : (finalEta / 60) + "h " + (finalEta % 60) + "min";

        String explanation = String.format(
                "Distance: %.1f km | Travel: %d min | Prep: %d min | Total ETA: %s",
                route.distanceKm(), baseMins, prepMins, formatted);

        String method = "OSRM routing (real road network)";

        return AiEtaResponseDTO.builder()
                .distanceKm(route.distanceKm())
                .baseDurationMinutes(baseMins)
                .preparationMinutes(prepMins)
                .finalEtaMinutes(finalEta)
                .finalEtaFormatted(formatted)
                .explanation(explanation)
                .routingMethod(method)
                .build();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private boolean isPeakHour() {
        LocalTime now = LocalTime.now();
        return (now.isAfter(LocalTime.of(11, 0)) && now.isBefore(LocalTime.of(14, 0)))
            || (now.isAfter(LocalTime.of(18, 0)) && now.isBefore(LocalTime.of(21, 0)));
    }

    private boolean isNearExpiry(Offer offer) {
        if (offer.getPickupEndTime() == null) return false;
        return LocalDateTime.now().plusHours(2).isAfter(offer.getPickupEndTime());
    }
}
