package com.beforeitgoes.backend.Services.Assistant;

import com.beforeitgoes.backend.Config.AssistantProperties;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.dto.assistant.AssistantAutocompleteRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantAutocompleteResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantChatRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantChatResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantHealthResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantRouteSuggestionsRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantRouteSuggestionsResponseDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AssistantService {

    private final AssistantProperties assistantProperties;
    private final AssistantFallbackService fallbackService;
    private final AssistantRouteKnowledgeService routeKnowledgeService;
    private final AssistantHuggingFaceClient huggingFaceClient;

    public AssistantService(
            AssistantProperties assistantProperties,
            AssistantFallbackService fallbackService,
            AssistantRouteKnowledgeService routeKnowledgeService,
            AssistantHuggingFaceClient huggingFaceClient
    ) {
        this.assistantProperties = assistantProperties;
        this.fallbackService = fallbackService;
        this.routeKnowledgeService = routeKnowledgeService;
        this.huggingFaceClient = huggingFaceClient;
    }

    public AssistantChatResponseDto chat(AssistantChatRequestDto request, CustomUserDetails currentUser) {
        AssistantRouteKnowledgeService.AssistantUserContext context = buildContext(
                request.userRole(),
                request.currentRoute(),
                request.locale(),
                request.message(),
                currentUser
        );

        AssistantChatResponseDto fallbackResponse = fallbackService.answer(request.message(), context);
        List<com.beforeitgoes.backend.dto.assistant.AssistantSuggestionDto> groundedSuggestions = fallbackResponse.suggestions();

        Optional<AssistantChatResponseDto> remoteResponse = huggingFaceClient.complete(
                request,
                context,
                fallbackResponse,
                groundedSuggestions
        );

        return remoteResponse.orElse(fallbackResponse);
    }

    public AssistantAutocompleteResponseDto autocomplete(AssistantAutocompleteRequestDto request, CustomUserDetails currentUser) {
        AssistantRouteKnowledgeService.AssistantUserContext context = buildContext(
                request.userRole(),
                request.currentRoute(),
                request.locale(),
                request.resolvedQuery(),
                currentUser
        );

        String query = request.resolvedQuery();
        int limit = sanitizeLimit(request.limit());
        return fallbackService.autocomplete(query, request.context(), context, limit);
    }

    public void recordAutocompleteSelection() {
        // Hook kept intentionally lightweight so the frontend can keep its current UX
        // without requiring a second background service for selection analytics.
    }

    public AssistantRouteSuggestionsResponseDto routeSuggestions(AssistantRouteSuggestionsRequestDto request, CustomUserDetails currentUser) {
        AssistantRouteKnowledgeService.AssistantUserContext context = buildContext(
                request.userRole(),
                request.currentRoute(),
                request.locale(),
                request.message(),
                currentUser
        );

        return new AssistantRouteSuggestionsResponseDto(
                fallbackService.routeSuggestions(request.message(), context, sanitizeLimit(request.limit()))
        );
    }

    public AssistantHealthResponseDto health() {
        return new AssistantHealthResponseDto(
                "ok",
                true,
                assistantProperties.getHuggingFace().isEnabled()
        );
    }

    private AssistantRouteKnowledgeService.AssistantUserContext buildContext(
            String requestedRole,
            String currentRoute,
            String locale,
            String sampleText,
            CustomUserDetails currentUser
    ) {
        Role effectiveRole = currentUser != null ? currentUser.getRole() : resolveAnonymousRole(requestedRole);
        String normalizedRoute = currentRoute == null || currentRoute.isBlank() ? "/home" : currentRoute.trim();
        boolean french = AssistantTextUtils.isFrench(locale, sampleText);

        return new AssistantRouteKnowledgeService.AssistantUserContext(
                effectiveRole,
                currentUser != null,
                french,
                normalizedRoute.startsWith("/admin/"),
                normalizedRoute
        );
    }

    private Role resolveAnonymousRole(String requestedRole) {
        if (requestedRole == null || requestedRole.isBlank()) {
            return null;
        }

        try {
            Role role = Role.valueOf(requestedRole.trim().toUpperCase());
            return role == Role.ADMIN ? null : role;
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private int sanitizeLimit(Integer requestedLimit) {
        int defaultLimit = assistantProperties.getMaxSuggestions();
        if (requestedLimit == null) {
            return defaultLimit;
        }

        return Math.min(Math.max(requestedLimit, 1), Math.max(defaultLimit, 8));
    }
}
