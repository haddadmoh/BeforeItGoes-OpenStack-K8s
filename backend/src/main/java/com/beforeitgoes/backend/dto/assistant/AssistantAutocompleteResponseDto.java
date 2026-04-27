package com.beforeitgoes.backend.dto.assistant;

import java.util.List;

public record AssistantAutocompleteResponseDto(
        List<String> suggestions
) {
}
