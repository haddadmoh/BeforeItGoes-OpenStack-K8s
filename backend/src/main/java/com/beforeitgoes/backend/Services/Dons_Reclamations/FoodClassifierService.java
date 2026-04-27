package com.beforeitgoes.backend.Services.Dons_Reclamations;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Map;

/**
 * Service client pour l'API Python de classification d'aliments.
 * Appelle le micro-service FastAPI entraîné sur Kaggle.
 */
@Slf4j
@Service
public class FoodClassifierService {

    @Value("${ml.food-classifier.url}")
    private String apiUrl;

    private WebClient webClient;

    /**
     * Classifie un aliment et retourne ses facteurs d'impact environnemental.
     * Format de retour :
     * {
     *   "category": "BREAD",
     *   "confidence": 0.85,
     *   "factors": { "co2PerKg": 1.5, "waterPerKg": 1600, "mealsPerKg": 2.5 }
     * }
     *
     * En cas d'échec → fallback sur facteurs moyens OTHER.
     */
    public Map<String, Object> classify(String foodName) {
        if (webClient == null) {
            webClient = WebClient.builder().baseUrl(apiUrl).build();
        }

        try {
            Map<String, Object> response = webClient.post()
                    .uri("/classify")
                    .bodyValue(Map.of("name", foodName))
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(3))
                    .block();

            log.debug("🧠 Classified '{}' → {}", foodName,
                    response != null ? response.get("category") : "null");

            return response != null ? response : getFallbackFactors();

        } catch (Exception e) {
            log.warn("⚠️ ML Classifier unavailable for '{}' — using fallback. Error: {}",
                    foodName, e.getMessage());
            return getFallbackFactors();
        }
    }

    /**
     * Fallback si l'API Python est down (timeout, crash, etc.).
     * Utilise les moyennes FAO globales.
     */
    private Map<String, Object> getFallbackFactors() {
        return Map.of(
                "category", "OTHER",
                "confidence", 0.0,
                "factors", Map.of(
                        "co2PerKg", 2.5,
                        "waterPerKg", 1500.0,
                        "mealsPerKg", 2.0
                )
        );
    }
}