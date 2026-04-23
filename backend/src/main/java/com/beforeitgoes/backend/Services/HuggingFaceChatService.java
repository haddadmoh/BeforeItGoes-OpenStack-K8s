package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Config.HuggingFaceProperties;
import com.beforeitgoes.backend.Exceptions.ChatUnavailableException;
import com.beforeitgoes.backend.Exceptions.ChatUpstreamException;
import com.beforeitgoes.backend.dto.chat.ChatMessageDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.netty.channel.ChannelOption;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import reactor.core.publisher.Mono;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class HuggingFaceChatService {

    private static final Logger logger = LoggerFactory.getLogger(HuggingFaceChatService.class);
    private static final int MAX_ATTEMPTS = 3;
    private static final int MAX_RETRY_TOKENS = 800;
    private static final long[] BACKOFF_MILLIS = {1000L, 2000L};

    private final HuggingFaceProperties huggingFaceProperties;
    private final ObjectMapper objectMapper;
    private final WebClient webClient;

    public HuggingFaceChatService(HuggingFaceProperties huggingFaceProperties, ObjectMapper objectMapper) {
        this.huggingFaceProperties = huggingFaceProperties;
        this.objectMapper = objectMapper;
        this.webClient = buildClient(huggingFaceProperties);
    }

    public String generateReply(String systemPrompt, List<ChatMessageDto> history, String userMessage) {
        if (huggingFaceProperties.getApiKey() == null || huggingFaceProperties.getApiKey().isBlank()) {
            throw new ChatUnavailableException("The BeforeItGoes assistant is not configured yet.");
        }

        ChatUpstreamException lastRetryableException = null;
        int maxTokens = huggingFaceProperties.getMaxOutputTokens();
        boolean retriedForIncompleteAnswer = false;

        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            Map<String, Object> requestBody = buildRequestBody(systemPrompt, history, userMessage, maxTokens);

            try {
                logger.info("Sending Hugging Face router chat request. attempt={} model={} maxTokens={}",
                        attempt,
                        huggingFaceProperties.getModel(),
                        maxTokens);

                String responseBody = webClient.post()
                        .uri("/chat/completions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .accept(MediaType.APPLICATION_JSON)
                        .bodyValue(requestBody)
                        .exchangeToMono(response -> response.bodyToMono(String.class)
                                .defaultIfEmpty("")
                                .flatMap(body -> handleResponse(response.statusCode(), body)))
                        .block(Duration.ofMillis(huggingFaceProperties.getTimeoutMs()));

                ChatCompletionResult result = parseCompletionResult(responseBody);
                if (result.content() == null || result.content().isBlank()) {
                    logger.error("Hugging Face router returned a response without assistant content. body={}", responseBody);
                    throw new ChatUpstreamException(HttpStatus.BAD_GATEWAY, "The chat provider returned an empty response.", responseBody);
                }

                if ((result.truncated() || looksCutOff(result.content())) && !retriedForIncompleteAnswer) {
                    retriedForIncompleteAnswer = true;
                    maxTokens = Math.min(Math.max(maxTokens + 160, maxTokens * 2), MAX_RETRY_TOKENS);
                    logger.warn("Retrying Hugging Face router request after incomplete assistant answer. attempt={} newMaxTokens={} finishReason={}",
                            attempt,
                            maxTokens,
                            result.finishReason());
                    continue;
                }

                if (result.truncated() || looksCutOff(result.content())) {
                    logger.error("Hugging Face router returned an incomplete assistant answer. finishReason={} body={}",
                            result.finishReason(),
                            responseBody);
                    throw new ChatUpstreamException(HttpStatus.BAD_GATEWAY, "The chat provider returned an incomplete response.", responseBody);
                }

                return result.content().trim();
            } catch (ChatUpstreamException exception) {
                if (!exception.isRetryable() || attempt == MAX_ATTEMPTS) {
                    throw exception;
                }

                lastRetryableException = exception;
                long backoffMillis = BACKOFF_MILLIS[Math.min(attempt - 1, BACKOFF_MILLIS.length - 1)];
                logger.warn("Retrying Hugging Face router request after status={} attempt={} delayMs={}",
                        exception.getStatus().value(),
                        attempt,
                        backoffMillis);
                sleep(backoffMillis);
            } catch (WebClientRequestException exception) {
                logger.error("Hugging Face router transport failure: {}", exception.getMessage(), exception);
                throw new ChatUpstreamException(HttpStatus.BAD_GATEWAY, "Could not reach the chat provider.");
            } catch (Exception exception) {
                logger.error("Unexpected Hugging Face router integration error: {}", exception.getMessage(), exception);
                throw new ChatUpstreamException(HttpStatus.BAD_GATEWAY, "Unexpected error while processing the chat provider response.");
            }
        }

        throw lastRetryableException == null
                ? new ChatUpstreamException(HttpStatus.BAD_GATEWAY, "Unexpected chat provider failure.")
                : lastRetryableException;
    }

    private Map<String, Object> buildRequestBody(
            String systemPrompt,
            List<ChatMessageDto> history,
            String userMessage,
            int maxTokens
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", huggingFaceProperties.getModel());
        body.put("messages", buildMessages(systemPrompt, history, userMessage));
        body.put("max_tokens", maxTokens);
        body.put("temperature", huggingFaceProperties.getTemperature());
        return body;
    }

    private List<Map<String, Object>> buildMessages(String systemPrompt, List<ChatMessageDto> history, String userMessage) {
        List<Map<String, Object>> messages = new ArrayList<>();
        messages.add(message("system", systemPrompt));

        if (history != null) {
            history.stream()
                    .filter(item -> item != null && item.role() != null && item.content() != null)
                    .limit(8)
                    .forEach(item -> messages.add(message(item.role(), item.content().trim())));
        }

        messages.add(message("user", userMessage.trim()));
        return messages;
    }

    private Map<String, Object> message(String role, String content) {
        return Map.of(
                "role", role,
                "content", content
        );
    }

    private WebClient buildClient(HuggingFaceProperties properties) {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, properties.getTimeoutMs())
                .responseTimeout(Duration.ofMillis(properties.getTimeoutMs()));

        return WebClient.builder()
                .baseUrl(properties.getApiUrl())
                .defaultHeader("Authorization", "Bearer " + properties.getApiKey())
                .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    private Mono<String> handleResponse(org.springframework.http.HttpStatusCode statusCode, String body) {
        if (statusCode.is2xxSuccessful()) {
            return Mono.just(body);
        }

        HttpStatus resolvedStatus = HttpStatus.resolve(statusCode.value());
        if (resolvedStatus == null) {
            resolvedStatus = HttpStatus.BAD_GATEWAY;
        }

        logger.error("Hugging Face router error status={} body={}", resolvedStatus.value(), body);

        if (resolvedStatus == HttpStatus.UNAUTHORIZED) {
            return Mono.error(new ChatUpstreamException(HttpStatus.UNAUTHORIZED, "The chat provider rejected the API key.", body));
        }

        if (resolvedStatus == HttpStatus.FORBIDDEN) {
            return Mono.error(new ChatUpstreamException(HttpStatus.FORBIDDEN, "The chat provider denied access to the model.", body));
        }

        if (resolvedStatus == HttpStatus.NOT_FOUND) {
            return Mono.error(new ChatUpstreamException(HttpStatus.NOT_FOUND, "The chat provider endpoint or model was not found.", body));
        }

        if (resolvedStatus == HttpStatus.GONE) {
            return Mono.error(new ChatUpstreamException(HttpStatus.GONE, "The chat provider endpoint is no longer available.", body));
        }

        if (resolvedStatus == HttpStatus.TOO_MANY_REQUESTS) {
            return Mono.error(new ChatUpstreamException(HttpStatus.TOO_MANY_REQUESTS, "The chat provider rate limit was reached.", body));
        }

        if (resolvedStatus.is5xxServerError()) {
            return Mono.error(new ChatUpstreamException(resolvedStatus, "The chat provider is temporarily unavailable.", body));
        }

        return Mono.error(new ChatUpstreamException(resolvedStatus, "The chat provider returned an unexpected error.", body));
    }

    private void sleep(long delayMillis) {
        try {
            Thread.sleep(delayMillis);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new ChatUpstreamException(HttpStatus.BAD_GATEWAY, "The chat retry flow was interrupted.");
        }
    }

    private ChatCompletionResult parseCompletionResult(String responseBody) throws Exception {
        JsonNode responseJson = objectMapper.readTree(responseBody);
        if (responseJson == null || responseJson.isNull()) {
            return new ChatCompletionResult(null, null);
        }

        JsonNode choices = responseJson.path("choices");
        if (!choices.isArray() || choices.isEmpty()) {
            return new ChatCompletionResult(null, null);
        }

        JsonNode firstChoice = choices.get(0);
        String finishReason = firstChoice.path("finish_reason").asText(null);
        JsonNode contentNode = firstChoice.path("message").path("content");

        if (contentNode.isTextual()) {
            return new ChatCompletionResult(contentNode.asText(), finishReason);
        }

        if (contentNode.isArray()) {
            return new ChatCompletionResult(extractTextFromContentArray(contentNode), finishReason);
        }

        return new ChatCompletionResult(null, finishReason);
    }

    private String extractTextFromContentArray(JsonNode contentNode) {
        StringBuilder builder = new StringBuilder();
        for (JsonNode item : contentNode) {
            String type = item.path("type").asText();
            JsonNode textNode = item.path("text");

            if (("text".equals(type) || "output_text".equals(type)) && textNode.isTextual()) {
                appendText(builder, textNode.asText());
                continue;
            }

            if (("text".equals(type) || "output_text".equals(type)) && textNode.path("value").isTextual()) {
                appendText(builder, textNode.path("value").asText());
            }
        }
        return builder.isEmpty() ? null : builder.toString();
    }

    private void appendText(StringBuilder builder, String value) {
        if (value == null || value.isBlank()) {
            return;
        }

        if (!builder.isEmpty()) {
            builder.append('\n');
        }
        builder.append(value);
    }

    private boolean looksCutOff(String content) {
        String trimmed = content == null ? "" : content.trim();
        if (trimmed.isBlank()) {
            return true;
        }

        return trimmed.endsWith(":")
                || trimmed.endsWith(",")
                || trimmed.endsWith(";")
                || trimmed.endsWith("-")
                || trimmed.endsWith("(")
                || trimmed.endsWith("[");
    }

    private record ChatCompletionResult(String content, String finishReason) {

        private boolean truncated() {
            return "length".equalsIgnoreCase(finishReason);
        }
    }
}
