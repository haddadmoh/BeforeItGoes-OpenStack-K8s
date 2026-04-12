package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.dto.dtoReclamations.ResponseSuggestionDto;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationMessage;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationMessageRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReclamationResponseAIService {

    private final ReclamationRepository reclamationRepository;
    private final ReclamationMessageRepository messageRepository;

    @Value("${groq.api.key}")
    private String groqApiKey;

    @Value("${groq.api.url}")
    private String groqApiUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ResponseSuggestionDto suggestResponse(Long reclamationId) {
        // 1. Récupère la réclamation et son contexte
        Reclamation reclamation = reclamationRepository.findById(reclamationId)
                .orElseThrow(() -> new RuntimeException("Reclamation not found: " + reclamationId));

        // 2. Récupère les derniers messages du chat (max 5, ordre chronologique)
        List<ReclamationMessage> allMessages = messageRepository
                .findByReclamation_IdOrderBySentAtAsc(reclamationId);

        int fromIndex = Math.max(0, allMessages.size() - 5);
        List<ReclamationMessage> recentMessages = allMessages.subList(fromIndex, allMessages.size());

        String chatContext = recentMessages.isEmpty()
                ? "Aucun message de chat échangé."
                : recentMessages.stream()
                .map(m -> "[" + m.getSenderRole() + "] " + m.getContent())
                .collect(Collectors.joining("\n"));

        // 3. Construit le prompt
        String systemPrompt = """
            Tu es un assistant pour les administrateurs d'une plateforme tunisienne anti-gaspillage alimentaire.
            Ta mission : générer une réponse professionnelle, claire et empathique à la réclamation d'un client.

            Règles strictes :
            - Réponds en FRANÇAIS
            - Maximum 4 phrases (sois concis)
            - Adapte le ton selon le type et la priorité :
              * FRAUDE/HAUTE → ton ferme + empathique + mention d'enquête
              * PANIER_NON_CONFORME → ton conciliant + proposition de solution (remboursement, geste commercial)
              * COMMERCE_ABSENT → ton compréhensif + excuses + action concrète
              * AUTRE → ton informatif et serviable
            - JAMAIS de promesses spécifiques (montants, dates exactes) — reste général
            - Termine par une phrase rassurante
            - Pas de formules comme "Je suis désolé" répétées, varie le vocabulaire

            RÈGLE ABSOLUE DE FORMAT :
            - Retourne UNIQUEMENT du JSON brut, rien d'autre
            - PAS de markdown, PAS de ```json, PAS de texte avant ou après
            - Structure exacte attendue :
            {"suggestion": "ta réponse en français ici", "tone": "professional", "confidence": 0.85}

            Commence ta réponse directement par { et termine-la par }
            """;

        String userPrompt = String.format("""
            Type: %s
            Priorité: %s
            Statut actuel: %s
            Sujet: %s
            Description du client: %s

            Historique du chat (derniers messages) :
            %s

            Génère une réponse adaptée.
            """,
                reclamation.getType(),
                reclamation.getPriority(),
                reclamation.getStatus(),
                reclamation.getSujet(),
                reclamation.getDescription(),
                chatContext
        );

        // 4. Appel Groq
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(groqApiKey);

            Map<String, Object> body = new HashMap<>();
            body.put("model", "moonshotai/kimi-k2-instruct-0905");
            body.put("temperature", 0.7);
            body.put("max_tokens", 400);

            body.put("messages", List.of(
                    Map.of("role", "system", "content", systemPrompt),
                    Map.of("role", "user", "content", userPrompt)
            ));

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            String response = restTemplate.postForObject(groqApiUrl, request, String.class);

            // 5. Parse la réponse
            JsonNode root = objectMapper.readTree(response);
            String content = root.path("choices").get(0).path("message").path("content").asText();

            // ✅ Nettoyage défensif : supprime les éventuels markdown fences
            content = content.trim();
            if (content.startsWith("```json")) {
                content = content.substring(7);
            }
            if (content.startsWith("```")) {
                content = content.substring(3);
            }
            if (content.endsWith("```")) {
                content = content.substring(0, content.length() - 3);
            }
            content = content.trim();

            // ✅ Log de debug pour voir ce que renvoie Kimi
            System.out.println("🤖 Kimi response: " + content);

            JsonNode parsed = objectMapper.readTree(content);

            return new ResponseSuggestionDto(
                    parsed.path("suggestion").asText(),
                    parsed.path("tone").asText("professional"),
                    parsed.path("confidence").asDouble(0.85)
            );

        } catch (Exception e) {
            // ✅ Affiche la stack trace dans le terminal pour identifier la cause exacte
            e.printStackTrace();
            System.err.println("❌ Erreur Groq/Kimi: " + e.getMessage());

            // Fallback : réponse générique si l'IA tombe
            return new ResponseSuggestionDto(
                    "Bonjour, nous avons bien reçu votre réclamation et notre équipe l'examine actuellement. " +
                            "Nous reviendrons vers vous dans les plus brefs délais avec une solution adaptée. Merci de votre patience.",
                    "professional",
                    0.5
            );
        }
    }
}