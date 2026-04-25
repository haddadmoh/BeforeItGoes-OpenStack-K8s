package com.beforeitgoes.backend.Services.Events.Implement;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.model:gemini-2.5-flash}")
    private String model;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String BASE_URL = "https://generativelanguage.googleapis.com";

    @PostConstruct
    void init() {
        if (apiKey == null || apiKey.isBlank() || "PUT_YOUR_KEY_HERE".equals(apiKey)) {
            throw new IllegalStateException(
                    "gemini.api.key not configured. Set GEMINI_API_KEY env var or update application.properties"
            );
        }
        this.webClient = WebClient.builder()
                .baseUrl(BASE_URL)
                .codecs(c -> c.defaultCodecs().maxInMemorySize(2 * 1024 * 1024)) // 2MB
                .build();
    }

    /**
     * Stream a generated event description from Gemini.
     * Returns a Flux of text chunks as they arrive.
     */
    public Flux<String> generateDescription(String title, String category,
                                            String notes, String language) {

        String lang = (language == null || language.isBlank()) ? "EN" : language.toUpperCase();
        String prompt = buildPrompt(title, category, notes, lang);

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of(
                        "parts", List.of(Map.of("text", prompt))
                )),
                "generationConfig", Map.of(
                        "temperature", 0.8,
                        "maxOutputTokens", 800,           // bumped from 400
                        "topP", 0.95,
                        "thinkingConfig", Map.of(
                                "thinkingBudget", 0           // disable thinking entirely
                        )
                )
        );

        // Gemini's streaming endpoint returns SSE-formatted JSON chunks
        return webClient.post()
                .uri(uriBuilder -> uriBuilder
                        .path("/v1beta/models/{model}:streamGenerateContent")
                        .queryParam("alt", "sse")
                        .queryParam("key", apiKey)
                        .build(model))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToFlux(String.class)
                .mapNotNull(this::extractTextFromChunk)
                .filter(s -> !s.isEmpty());
    }

    /**
     * Gemini returns each SSE chunk as a JSON object. Extract the text portion.
     * Shape: { "candidates": [{ "content": { "parts": [{ "text": "..." }] } }] }
     */
    private String extractTextFromChunk(String json) {
        try {
            JsonNode root = objectMapper.readTree(json);
            JsonNode candidates = root.path("candidates");
            if (!candidates.isArray() || candidates.isEmpty()) return "";
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (!parts.isArray() || parts.isEmpty()) return "";
            return parts.get(0).path("text").asText("");
        } catch (Exception e) {
            // Malformed chunk — skip, don't break the stream
            return "";
        }
    }

    // ─── Prompt templates ─────────────────────────────────

    private String buildPrompt(String title, String category, String notes, String language) {
        String cleanNotes = (notes == null || notes.isBlank())
                ? "(no additional details provided)"
                : notes.trim();

        return switch (language) {
            case "FR" -> buildFrenchPrompt(title, category, cleanNotes);
            case "AR" -> buildArabicPrompt(title, category, cleanNotes);
            default   -> buildEnglishPrompt(title, category, cleanNotes);
        };
    }

    private String buildEnglishPrompt(String title, String category, String notes) {
        return """
            You are writing a short marketing description for a community event on BeforeItGoes, \
            a food waste prevention platform in Tunisia. Write 3-4 engaging sentences in English, \
            with a friendly and inviting tone, suitable for a public event listing.

            Event title: "%s"
            Category: %s
            Organizer's notes: %s

            Rules:
            - Do NOT include specific dates, times, or addresses (they appear separately).
            - Do NOT invent details the organizer didn't provide.
            - Focus on the value for participants and the food waste / sustainability angle.
            - Output ONLY the description text — no preamble, no titles, no quotes, no markdown.
            """.formatted(title, category, notes);
    }

    private String buildFrenchPrompt(String title, String category, String notes) {
        return """
            Vous rédigez une courte description marketing pour un événement communautaire sur \
            BeforeItGoes, une plateforme de prévention du gaspillage alimentaire en Tunisie. \
            Rédigez 3-4 phrases engageantes en français, avec un ton convivial et accueillant, \
            adaptées à une annonce publique.

            Titre de l'événement : « %s »
            Catégorie : %s
            Notes de l'organisateur : %s

            Règles :
            - N'incluez PAS de dates, d'horaires ou d'adresses spécifiques (ils apparaissent séparément).
            - N'inventez PAS de détails non fournis par l'organisateur.
            - Mettez en avant la valeur pour les participants et la lutte contre le gaspillage alimentaire.
            - Produisez UNIQUEMENT le texte de la description — sans préambule, sans titres, sans guillemets, sans markdown.
            """.formatted(title, category, notes);
    }

    private String buildArabicPrompt(String title, String category, String notes) {
        return """
            أنت تكتب وصفاً تسويقياً قصيراً لفعالية مجتمعية على منصة BeforeItGoes، \
            وهي منصة للحدّ من هدر الطعام في تونس. اكتب 3 إلى 4 جمل جذابة باللغة العربية الفصحى، \
            بنبرة ودّية ومرحّبة، مناسبة لإعلان عام.

            عنوان الفعالية: «%s»
            الفئة: %s
            ملاحظات المنظّم: %s

            القواعد:
            - لا تُدرج تواريخ أو أوقات أو عناوين محدّدة (فهي تظهر بشكل منفصل).
            - لا تختلق تفاصيل لم يوفّرها المنظّم.
            - ركّز على القيمة المقدّمة للمشاركين وعلى جانب مكافحة هدر الطعام.
            - أخرج نصّ الوصف فقط — دون مقدّمة، ودون عناوين، ودون علامات اقتباس، ودون تنسيق ماركداون.
            """.formatted(title, category, notes);
    }
}