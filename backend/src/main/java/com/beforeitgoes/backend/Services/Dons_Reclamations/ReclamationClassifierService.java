package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.dto.dtoReclamations.ClassificationDto;
import com.beforeitgoes.backend.dto.dtoReclamations.ClassifyRequestDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReclamationClassifierService {

    @Value("${groq.api.key}")
    private String apiKey;

    @Value("${groq.api.url}")
    private String apiUrl;

    private final ObjectMapper objectMapper;

    // ✅ Cache simple pour éviter les appels répétés
    private final Map<String, ClassificationDto> cache = new ConcurrentHashMap<>();

    public ClassificationDto classify(ClassifyRequestDto request) {

        // ✅ Cache key
        String raw = (request.getSujet() != null ? request.getSujet() : "")
                + (request.getDescription() != null ? request.getDescription() : "");
        String cacheKey = raw.substring(0, Math.min(100, raw.length()));

        if (cache.containsKey(cacheKey)) {
            log.info("✅ Cache hit for classification");
            return cache.get(cacheKey);
        }

        try {
            String prompt = buildPrompt(request);

            WebClient client = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                    .build();

            Map<String, Object> body = Map.of(
                    "model", "moonshotai/kimi-k2-instruct-0905",
                    "temperature", 0.1,
                    "max_tokens", 256,
                    "messages", List.of(
                            Map.of("role", "user", "content", prompt)
                    )
            );

            String response = client.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            ClassificationDto result = parseResponse(response);

            // ✅ Sauvegarde en cache
            cache.put(cacheKey, result);
            return result;

        } catch (Exception e) {
            log.error("Groq classification error: {}", e.getMessage(), e);
            return ClassificationDto.builder()
                    .type("AUTRE")
                    .priority("MOYENNE")
                    .confidence(0)
                    .reason("Classification unavailable")
                    .build();
        }
    }

    private String buildPrompt(ClassifyRequestDto request) {
        return """
            You are a food donation platform complaint classifier.
            Analyze this complaint and respond ONLY with a valid JSON object.

            Subject: %s
            Description: %s

            Classification rules:
            - PANIER_NON_CONFORME: basket content doesn't match description, missing items, bad quality
            - COMMERCE_ABSENT: vendor not present at pickup time, store closed
            - FRAUDE: fake offer, scam, misleading information, expired food
            - AUTRE: anything else

            Priority rules:
            - HAUTE: urgent, food safety risk, fraud, repeated issue
            - MOYENNE: moderate inconvenience, partial issue
            - BASSE: minor complaint, first occurrence

            Respond ONLY with this exact JSON, no markdown, no explanation:
            {"type":"PANIER_NON_CONFORME|COMMERCE_ABSENT|FRAUDE|AUTRE","priority":"BASSE|MOYENNE|HAUTE","confidence":0-100,"reason":"one short sentence"}
            """.formatted(
                request.getSujet() != null ? request.getSujet() : "",
                request.getDescription() != null ? request.getDescription() : ""
        );
    }

    private ClassificationDto parseResponse(String response) throws Exception {
        JsonNode root = objectMapper.readTree(response);

        // ✅ Groq/OpenAI response structure
        String content = root
                .path("choices")
                .get(0)
                .path("message")
                .path("content")
                .asText();

        log.info("Groq raw response: {}", content);

        // ✅ Nettoie si Groq ajoute du markdown
        content = content.trim();
        if (content.startsWith("```")) {
            content = content.replaceAll("```json", "").replaceAll("```", "").trim();
        }
        if (content.contains("{")) {
            content = content.substring(content.indexOf("{"), content.lastIndexOf("}") + 1);
        }

        return objectMapper.readValue(content, ClassificationDto.class);
    }
}