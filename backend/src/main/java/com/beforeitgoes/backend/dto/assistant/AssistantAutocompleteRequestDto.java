package com.beforeitgoes.backend.dto.assistant;

import jakarta.validation.constraints.Size;

public record AssistantAutocompleteRequestDto(
        @Size(max = 250, message = "Autocomplete query is too long")
        String query,
        @Size(max = 250, message = "Autocomplete text is too long")
        String text,
        @Size(max = 255, message = "Current route is too long")
        String currentRoute,
        @Size(max = 32, message = "User role is too long")
        String userRole,
        @Size(max = 16, message = "Locale is too long")
        String locale,
        @Size(max = 64, message = "Context is too long")
        String context,
        Integer limit
) {

    public String resolvedQuery() {
        if (query != null && !query.isBlank()) {
            return query;
        }
        return text;
    }
}
