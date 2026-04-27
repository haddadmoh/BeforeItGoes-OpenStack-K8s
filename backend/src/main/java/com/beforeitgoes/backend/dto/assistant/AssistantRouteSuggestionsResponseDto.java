package com.beforeitgoes.backend.dto.assistant;

import java.util.List;

public record AssistantRouteSuggestionsResponseDto(
        List<AssistantSuggestionDto> routes
) {
}
