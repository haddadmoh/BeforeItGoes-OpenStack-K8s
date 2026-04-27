package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationUnit;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import com.beforeitgoes.backend.dto.dtoDonations.ImpactDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ImpactService {

    private final DonationRepository donationRepository;
    private final FoodClassifierService foodClassifierService; // ✅ NEW

    // Facteur de conversion fixe (ADEME)
    private static final double KM_PER_CO2 = 4.0;

    /**
     * Calcule l'impact personnel d'un vendor à partir de ses donations LIVREE,
     * enrichi par le classificateur ML pour obtenir des facteurs précis par aliment.
     */
    public ImpactDto getVendorImpact(Long vendorId) {
        // 1. Récupère toutes les donations LIVREE du vendor
        List<Donation> allLivree = donationRepository.findAll().stream()
                .filter(d -> d.getVendor() != null && vendorId.equals(d.getVendor().getId()))
                .filter(d -> d.getStatus() == DonationStatus.LIVREE)
                .filter(d -> d.getDeliveredAt() != null)
                .toList();

        log.info("🧠 Computing impact for vendor {} with {} delivered donations",
                vendorId, allLivree.size());

        // 2. Accumulateurs d'impact (enrichis par ML)
        double totalKg = 0;
        double totalMeals = 0;
        double totalCo2 = 0;
        double totalWater = 0;
        double monthKg = 0;

        LocalDateTime monthStart = LocalDateTime.now()
                .with(TemporalAdjusters.firstDayOfMonth())
                .toLocalDate().atStartOfDay();

        // 3. Pour chaque donation, on classifie via ML et on applique les facteurs précis
        for (Donation d : allLivree) {
            double kg = convertToKg(d.getQuantity(), d.getUnit());
            totalKg += kg;

            if (!d.getDeliveredAt().isBefore(monthStart)) {
                monthKg += kg;
            }

            // 🧠 Classification ML pour cette donation
            String foodName = (d.getOffer() != null && d.getOffer().getTitle() != null)
                    ? d.getOffer().getTitle()
                    : "other";

            Map<String, Object> classification = foodClassifierService.classify(foodName);

            @SuppressWarnings("unchecked")
            Map<String, Object> factors = (Map<String, Object>) classification.get("factors");

            double co2PerKg = toDouble(factors.get("co2PerKg"));
            double waterPerKg = toDouble(factors.get("waterPerKg"));
            double mealsPerKg = toDouble(factors.get("mealsPerKg"));

            totalCo2 += kg * co2PerKg;
            totalWater += kg * waterPerKg;
            totalMeals += kg * mealsPerKg;
        }

        // 4. Calculs dérivés
        double equivalentCarKm = totalCo2 * KM_PER_CO2;

        int totalDonations = allLivree.size();
        int totalAssociationsHelped = (int) allLivree.stream()
                .filter(d -> d.getAssociation() != null)
                .map(d -> d.getAssociation().getId())
                .collect(Collectors.toSet())
                .size();

        // 5. Niveau + message motivationnel
        String level = computeImpactLevel(totalKg);
        String message = buildMotivationalMessage(totalKg, monthKg, totalDonations);

        // 6. Round les valeurs pour UI propre
        return new ImpactDto(
                roundOne(totalKg),
                roundOne(monthKg),
                roundOne(totalMeals),
                roundOne(totalCo2),
                roundOne(totalWater),
                roundOne(equivalentCarKm),
                totalDonations,
                totalAssociationsHelped,
                level,
                message
        );
    }

    // ════════════════════════════════════════
    // ── Helpers ──
    // ════════════════════════════════════════

    private double convertToKg(Integer quantity, DonationUnit unit) {
        if (quantity == null || unit == null) return 0;
        double q = quantity.doubleValue();
        return switch (unit) {
            case KG -> q;
            case LITERS -> q * 1.0;
            case PIECES -> q * 0.3;
            case PORTIONS -> q * 0.25;
        };
    }

    /** Conversion safe d'un objet en double (gère Integer/Long/Double). */
    private double toDouble(Object value) {
        if (value == null) return 0;
        if (value instanceof Number) {
            return ((Number) value).doubleValue();
        }
        return 0;
    }

    private String computeImpactLevel(double totalKg) {
        if (totalKg >= 500) return "Hero";
        if (totalKg >= 200) return "Champion";
        if (totalKg >= 50)  return "Regular";
        if (totalKg > 0)    return "Starter";
        return "Newcomer";
    }

    private String buildMotivationalMessage(double totalKg, double monthKg, int totalDonations) {
        if (totalKg == 0) {
            return "🌱 Ready to make your first impact? Create your first donation!";
        }
        if (totalKg < 10) {
            return "🌿 Great start! Every kilogram saved makes a difference.";
        }
        if (totalKg < 50) {
            return "💪 You're building real momentum. Keep it up!";
        }
        if (totalKg < 200) {
            return "🔥 Amazing work! You're making a real impact on food waste.";
        }
        if (totalKg < 500) {
            return "🏆 You're a Zero Waste Champion! Thank you for your contribution.";
        }
        return "🦸 You're a true Anti-Waste Hero! Your impact is extraordinary.";
    }

    private Double roundOne(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}