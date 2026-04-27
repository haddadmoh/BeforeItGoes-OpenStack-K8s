package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationPriority;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.beforeitgoes.backend.dto.dtoReclamations.PredictionDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReclamationPredictionService {

    private final ReclamationRepository repo;

    public PredictionDto predict(String typeStr, String priorityStr) {

        // ✅ Passe String directement — native query accepte String
        Double avgHours = repo.avgResolutionHours(typeStr, priorityStr);
        Long count = repo.countResolved(typeStr, priorityStr);
        Long openCount = repo.countOpenReclamations();

        // ✅ Parse priority pour le fallback uniquement
        ReclamationPriority priority = null;
        try { priority = ReclamationPriority.valueOf(priorityStr); } catch (Exception ignored) {}

        // ✅ Fallback si pas assez de données
        if (avgHours == null || count == null || count < 2) {
            return buildFallback(priority, count == null ? 0 : count.intValue());
        }

        // ✅ Ajustement selon charge actuelle
        double loadFactor = 1.0;
        if (openCount != null && openCount > 20) loadFactor = 1.5;
        else if (openCount != null && openCount > 10) loadFactor = 1.2;

        double adjustedHours = avgHours * loadFactor;

        // ✅ Calcul min/max (±20%)
        int minHours = (int) Math.max(1, adjustedHours * 0.8);
        int maxHours = (int) (adjustedHours * 1.2);

        int minDays = (int) Math.ceil(minHours / 24.0);
        int maxDays = (int) Math.ceil(maxHours / 24.0);

        // ✅ Confidence basée sur le nombre de données
        int confidence = Math.min(95, 50 + (count.intValue() * 5));

        String label = buildLabel(minDays, maxDays);

        log.info("Prediction: type={}, priority={}, avg={}h, basedOn={}, label={}",
                typeStr, priorityStr, avgHours, count, label);

        return PredictionDto.builder()
                .minDays(minDays)
                .maxDays(maxDays)
                .confidence(confidence)
                .basedOn(count.intValue())
                .label(label)
                .build();
    }

    private PredictionDto buildFallback(ReclamationPriority priority, int basedOn) {
        int min, max;

        if (priority == ReclamationPriority.HAUTE) {
            min = 1; max = 2;
        } else if (priority == ReclamationPriority.MOYENNE) {
            min = 2; max = 5;
        } else {
            min = 3; max = 7;
        }

        return PredictionDto.builder()
                .minDays(min)
                .maxDays(max)
                .confidence(40)
                .basedOn(basedOn)
                .label(buildLabel(min, max))
                .build();
    }

    private String buildLabel(int minDays, int maxDays) {
        if (minDays == maxDays) {
            return minDays == 1 ? "About 1 day" : "About " + minDays + " days";
        }
        if (minDays == 0 || (minDays == 1 && maxDays == 1)) {
            return "Less than 1 day";
        }
        return minDays + "–" + maxDays + " days";
    }
}