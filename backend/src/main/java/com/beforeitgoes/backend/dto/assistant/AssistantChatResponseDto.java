package com.beforeitgoes.backend.dto.assistant;

import java.util.List;

public record AssistantChatResponseDto(
        String reply,
        List<AssistantSuggestionDto> suggestions,
        double confidence,
        String source
) {
}
