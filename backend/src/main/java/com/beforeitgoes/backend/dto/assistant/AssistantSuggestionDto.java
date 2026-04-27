package com.beforeitgoes.backend.dto.assistant;

public record AssistantSuggestionDto(
        String label,
        String route,
        String action,
        String reason
) {
}
