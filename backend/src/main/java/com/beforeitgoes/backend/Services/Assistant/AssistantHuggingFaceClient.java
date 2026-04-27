package com.beforeitgoes.backend.Services.Assistant;

import com.beforeitgoes.backend.Config.AssistantProperties;
import com.beforeitgoes.backend.dto.assistant.AssistantChatRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantChatResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantSuggestionDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.netty.channel.ChannelOption;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AssistantHuggingFaceClient {

    private static final Logger logger = LoggerFactory.getLogger(AssistantHuggingFaceClient.class);

    private final AssistantProperties assistantProperties;
    private final ObjectMapper objectMapper;

    public AssistantHuggingFaceClient(AssistantProperties assistantProperties, ObjectMapper objectMapper) {
        this.assistantProperties = assistantProperties;
        this.objectMapper = objectMapper;
    }

    public Optional<AssistantChatResponseDto> complete(
            AssistantChatRequestDto request,
            AssistantRouteKnowledgeService.AssistantUserContext context,
            AssistantChatResponseDto fallbackResponse,
            List<AssistantSuggestionDto> groundedSuggestions
    ) {
        AssistantProperties.HuggingFace properties = assistantProperties.getHuggingFace();
        if (!properties.isEnabled() || properties.getUrl() == null || properties.getUrl().isBlank()) {
            return Optional.empty();
        }

        try {
            String responseBody = buildClient(properties)
                    .post()
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .bodyValue(buildPayload(request, context, fallbackResponse, groundedSuggestions))
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(Duration.ofMillis(properties.getTimeoutMs()));

            if (responseBody == null || responseBody.isBlank()) {
                return Optional.empty();
            }

            return parseResponse(responseBody, groundedSuggestions, fallbackResponse.confidence());
        } catch (WebClientRequestException exception) {
            logger.warn("Assistant remote provider unavailable: {}", exception.getMessage());
            return Optional.empty();
        } catch (Exception exception) {
            logger.warn("Assistant remote provider failed: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private WebClient buildClient(AssistantProperties.HuggingFace properties) {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, properties.getTimeoutMs())
                .responseTimeout(Duration.ofMillis(properties.getTimeoutMs()));

        WebClient.Builder builder = WebClient.builder()
                .baseUrl(properties.getUrl())
                .clientConnector(new ReactorClientHttpConnector(httpClient));

        if (properties.getApiKey() != null && !properties.getApiKey().isBlank()) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + properties.getApiKey());
        }

        return builder.build();
    }

    private Map<String, Object> buildPayload(
            AssistantChatRequestDto request,
            AssistantRouteKnowledgeService.AssistantUserContext context,
            AssistantChatResponseDto fallbackResponse,
            List<AssistantSuggestionDto> groundedSuggestions
    ) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("message", request.message());
        payload.put("currentRoute", request.currentRoute());
        payload.put("userRole", context.role() == null ? null : context.role().name());
        payload.put("locale", request.locale());
        payload.put("history", request.history());
        payload.put("fallbackReply", fallbackResponse.reply());
        payload.put("routeSuggestions", groundedSuggestions);
        return payload;
    }

    private Optional<AssistantChatResponseDto> parseResponse(
            String responseBody,
            List<AssistantSuggestionDto> groundedSuggestions,
            double fallbackConfidence
    ) throws Exception {
        JsonNode jsonNode = objectMapper.readTree(responseBody);
        if (jsonNode == null || jsonNode.isNull()) {
            return Optional.empty();
        }

        String reply = null;
        if (jsonNode.path("reply").isTextual()) {
            reply = jsonNode.path("reply").asText();
        } else if (jsonNode.path("message").isTextual()) {
            reply = jsonNode.path("message").asText();
        } else if (jsonNode.path("response").isTextual()) {
            reply = jsonNode.path("response").asText();
        }

        if (reply == null || reply.isBlank()) {
            return Optional.empty();
        }

        String normalizedReply = AssistantTextUtils.normalize(reply);
        if (AssistantTextUtils.containsAny(normalizedReply, "localhost", "api/", "spring boot", "hugging face", "backend endpoint")) {
            return Optional.empty();
        }

        double confidence = jsonNode.path("confidence").isNumber()
                ? jsonNode.path("confidence").asDouble()
                : Math.max(0.72, fallbackConfidence);

        return Optional.of(new AssistantChatResponseDto(
                reply.trim(),
                groundedSuggestions,
                confidence,
                "huggingface"
        ));
    }
}
