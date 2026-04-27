package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationUnit;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.VendorWeeklyGoal;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.VendorWeeklyGoalRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.dtoDonations.WeeklyGoalDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@Service
@RequiredArgsConstructor
public class VendorWeeklyGoalService {

    private final VendorWeeklyGoalRepository goalRepository;
    private final DonationRepository donationRepository;
    private final UserRepository userRepository;

    /**
     * Récupère le widget complet pour un vendor.
     * Si pas d'objectif existant → auto-calcule et crée.
     */
    public WeeklyGoalDto getWeeklyGoalWidget(Long vendorId) {
        // 1. Charge ou crée l'objectif
        VendorWeeklyGoal goal = goalRepository.findByVendor_Id(vendorId)
                .orElseGet(() -> createAutoGoal(vendorId));

        // 2. Calcule les donations LIVREE de la semaine courante
        LocalDateTime weekStart = LocalDateTime.now()
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .toLocalDate()
                .atStartOfDay();
        LocalDateTime weekEnd = weekStart.plusDays(7).minusSeconds(1);

        Double currentKg = calculateKgInPeriod(vendorId, weekStart, weekEnd);

        // 3. Semaine précédente pour comparaison
        LocalDateTime prevStart = weekStart.minusDays(7);
        LocalDateTime prevEnd = weekStart.minusSeconds(1);
        Double previousWeekKg = calculateKgInPeriod(vendorId, prevStart, prevEnd);

        // 4. Jours restants dans la semaine
        int daysRemaining = 7 - LocalDateTime.now().getDayOfWeek().getValue() + 1;
        if (daysRemaining < 0) daysRemaining = 0;

        // 5. Calculs dérivés
        Double remainingKg = Math.max(0, goal.getGoalKg() - currentKg);
        Double progressPercent = goal.getGoalKg() > 0
                ? Math.min(100, (currentKg / goal.getGoalKg()) * 100)
                : 0.0;
        Boolean goalReached = currentKg >= goal.getGoalKg();

        // 6. Message motivationnel
        String message = buildMotivationalMessage(progressPercent, daysRemaining, goalReached);

        return new WeeklyGoalDto(
                goal.getGoalKg(),
                currentKg,
                remainingKg,
                Math.round(progressPercent * 10.0) / 10.0,
                daysRemaining,
                previousWeekKg,
                message,
                goalReached,
                goal.getIsManual()
        );
    }

    /**
     * Le vendor modifie manuellement son objectif.
     */
    public WeeklyGoalDto updateGoal(Long vendorId, Double newGoalKg) {
        if (newGoalKg == null || newGoalKg <= 0) {
            throw new RuntimeException("L'objectif doit être supérieur à 0 kg");
        }

        VendorWeeklyGoal goal = goalRepository.findByVendor_Id(vendorId)
                .orElseGet(() -> {
                    User vendor = userRepository.findById(vendorId)
                            .orElseThrow(() -> new RuntimeException("Vendor not found"));
                    return VendorWeeklyGoal.builder()
                            .vendor(vendor)
                            .goalKg(newGoalKg)
                            .isManual(true)
                            .build();
                });

        goal.setGoalKg(newGoalKg);
        goal.setIsManual(true);
        goalRepository.save(goal);

        return getWeeklyGoalWidget(vendorId);
    }

    /**
     * Reset à l'objectif auto-calculé (le vendor veut revenir à la valeur suggérée).
     */
    public WeeklyGoalDto resetToAuto(Long vendorId) {
        goalRepository.findByVendor_Id(vendorId).ifPresent(goalRepository::delete);
        return getWeeklyGoalWidget(vendorId);
    }

    // ════════════════════════════════════════
    // ── Helpers privés ──
    // ════════════════════════════════════════

    /**
     * Crée un objectif auto-calculé pour un nouveau vendor.
     * Formule : moyenne des 4 dernières semaines livrées + 10%.
     * Minimum : 5 kg.
     */
    private VendorWeeklyGoal createAutoGoal(Long vendorId) {
        User vendor = userRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found: " + vendorId));

        LocalDateTime fourWeeksAgo = LocalDateTime.now().minusWeeks(4);
        Double totalKg4Weeks = calculateKgInPeriod(vendorId, fourWeeksAgo, LocalDateTime.now());

        Double avgWeekly = totalKg4Weeks / 4.0;
        Double autoGoal = Math.max(5.0, avgWeekly * 1.10); // +10% de progression
        autoGoal = Math.round(autoGoal * 10.0) / 10.0; // 1 décimale

        VendorWeeklyGoal goal = VendorWeeklyGoal.builder()
                .vendor(vendor)
                .goalKg(autoGoal)
                .isManual(false)
                .build();

        return goalRepository.save(goal);
    }

    /**
     * Calcule le total de kg des donations LIVREE dans une période,
     * en convertissant les unités différentes en kg équivalent.
     */
    private Double calculateKgInPeriod(Long vendorId, LocalDateTime start, LocalDateTime end) {
        List<Donation> donations = donationRepository.findAll().stream()
                .filter(d -> d.getVendor() != null && vendorId.equals(d.getVendor().getId()))
                .filter(d -> d.getStatus() == DonationStatus.LIVREE)
                .filter(d -> d.getDeliveredAt() != null
                        && !d.getDeliveredAt().isBefore(start)
                        && !d.getDeliveredAt().isAfter(end))
                .toList();

        double total = 0.0;
        for (Donation d : donations) {
            total += convertToKg(d.getQuantity(), d.getUnit());
        }
        return Math.round(total * 10.0) / 10.0;
    }

    /**
     * Conversion approximative d'unités en kg équivalent
     * (pour agréger les donations de types différents).
     */
    private double convertToKg(Integer quantity, DonationUnit unit) {
        if (quantity == null) return 0;
        double q = quantity.doubleValue();
        return switch (unit) {
            case KG -> q;
            case LITERS -> q * 1.0;        // 1L ≈ 1kg pour liquides alimentaires
            case PIECES -> q * 0.3;        // 1 pièce moyenne ≈ 300g
            case PORTIONS -> q * 0.25;     // 1 portion ≈ 250g
        };
    }

    /**
     * Message motivationnel dynamique selon la progression.
     */
    private String buildMotivationalMessage(Double progressPercent, Integer daysRemaining, Boolean goalReached) {
        if (goalReached) {
            if (progressPercent > 120) return "🏆 Incredible! You're a Zero Waste Champion this week!";
            return "🎉 Goal reached! Amazing work, keep the momentum!";
        }

        if (progressPercent >= 80) return "🔥 Almost there! Just a little more to smash your goal!";
        if (progressPercent >= 50) return "💪 Great progress! You're halfway through!";
        if (progressPercent >= 25) return "👍 Good start! Keep going, every donation counts!";

        if (daysRemaining <= 2) return "⏰ Time's running out! Let's push for your goal!";
        if (daysRemaining <= 4) return "🌱 The week is young, you've got time to reach your goal!";

        return "🚀 New week, new opportunities to reduce food waste!";
    }
}