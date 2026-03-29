package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Config.ChatbotProperties;
import com.beforeitgoes.backend.Exceptions.ChatUnavailableException;
import com.beforeitgoes.backend.Exceptions.ChatUpstreamException;
import com.beforeitgoes.backend.dto.chat.ChatRequestDto;
import com.beforeitgoes.backend.dto.chat.ChatResponseDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ChatService {

    private static final Duration CACHE_TTL = Duration.ofSeconds(30);
    private static final Logger logger = LoggerFactory.getLogger(ChatService.class);

    private final ChatbotProperties chatbotProperties;
    private final ChatKnowledgeBaseService chatKnowledgeBaseService;
    private final ChatScopePolicyService chatScopePolicyService;
    private final ChatPersonalizationService chatPersonalizationService;
    private final HuggingFaceChatService huggingFaceChatService;
    private final ConcurrentHashMap<String, CacheEntry> responseCache = new ConcurrentHashMap<>();

    public ChatService(
            ChatbotProperties chatbotProperties,
            ChatKnowledgeBaseService chatKnowledgeBaseService,
            ChatScopePolicyService chatScopePolicyService,
            ChatPersonalizationService chatPersonalizationService,
            HuggingFaceChatService huggingFaceChatService
    ) {
        this.chatbotProperties = chatbotProperties;
        this.chatKnowledgeBaseService = chatKnowledgeBaseService;
        this.chatScopePolicyService = chatScopePolicyService;
        this.chatPersonalizationService = chatPersonalizationService;
        this.huggingFaceChatService = huggingFaceChatService;
    }

    public ChatResponseDto chat(ChatRequestDto requestDto, CustomUserDetails currentUser) {
        String userMessage = requestDto.message().trim();
        List<com.beforeitgoes.backend.dto.chat.ChatMessageDto> history = requestDto.history() == null ? List.of() : requestDto.history();
        ChatKnowledgeBaseService.ChatLanguage language = chatKnowledgeBaseService.detectLanguage(userMessage);

        if (!chatbotProperties.isEnabled()) {
            return new ChatResponseDto(chatScopePolicyService.unavailableReply(userMessage), false, true);
        }

        ChatScopePolicyService.ChatScopeDecision scopeDecision = chatScopePolicyService.evaluateRequest(userMessage, history);
        if (!scopeDecision.allowed()) {
            return new ChatResponseDto(scopeDecision.reply(), false, true);
        }

        Optional<String> directAnswer = chatPersonalizationService.tryAnswerDirect(userMessage, currentUser);
        if (directAnswer.isPresent()) {
            return new ChatResponseDto(directAnswer.get(), currentUser != null, true);
        }

        String safeUserContext = "";
        if (chatKnowledgeBaseService.isPersonalQuestion(userMessage)) {
            safeUserContext = chatPersonalizationService.buildSafeUserContext(currentUser);
            if (safeUserContext.isBlank()) {
                safeUserContext = "- No authenticated user context is available. If the user asks about their own account, tell them to sign in first.";
            }
        }

        String systemPrompt = chatKnowledgeBaseService.buildSystemPrompt(safeUserContext, language);
        String cacheKey = buildCacheKey(userMessage, history, safeUserContext, currentUser);
        ChatResponseDto cached = getCachedResponse(cacheKey);
        if (cached != null) {
            return cached;
        }

        try {
            String reply = huggingFaceChatService.generateReply(systemPrompt, history, userMessage);
            ChatScopePolicyService.ReplyDecision replyDecision = chatScopePolicyService.validateAssistantReply(reply, userMessage);
            ChatResponseDto response = new ChatResponseDto(replyDecision.reply(), !safeUserContext.isBlank(), replyDecision.fallback());
            responseCache.put(cacheKey, new CacheEntry(response, Instant.now().plus(CACHE_TTL)));
            return response;
        } catch (ChatUnavailableException | ChatUpstreamException exception) {
            logger.warn("Chatbot reply fallback triggered: {}", exception.getMessage());
            return new ChatResponseDto(chatScopePolicyService.unavailableReply(userMessage), false, true);
        }
    }

    private ChatResponseDto getCachedResponse(String cacheKey) {
        CacheEntry entry = responseCache.get(cacheKey);
        if (entry == null) {
            return null;
        }

        if (entry.expiresAt().isBefore(Instant.now())) {
            responseCache.remove(cacheKey);
            return null;
        }

        return entry.response();
    }

    private String buildCacheKey(
            String userMessage,
            List<com.beforeitgoes.backend.dto.chat.ChatMessageDto> history,
            String safeUserContext,
            CustomUserDetails currentUser
    ) {
        StringBuilder builder = new StringBuilder();
        builder.append(normalize(userMessage)).append("||");
        builder.append(currentUser == null ? "guest" : currentUser.getUsername()).append("||");
        builder.append(normalize(safeUserContext)).append("||");

        history.stream()
                .filter(Objects::nonNull)
                .limit(8)
                .forEach(message -> builder
                        .append(message.role()).append(':')
                        .append(normalize(message.content()))
                        .append("||"));

        return builder.toString();
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase();
    }

    private record CacheEntry(
            ChatResponseDto response,
            Instant expiresAt
    ) {
    }
}
