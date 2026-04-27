package com.beforeitgoes.backend.dto.assistant;

import jakarta.validation.constraints.Size;

public record AssistantRouteSuggestionsRequestDto(
        @Size(max = 500, message = "Suggestion message is too long")
        String message,
        @Size(max = 255, message = "Current route is too long")
        String currentRoute,
        @Size(max = 32, message = "User role is too long")
        String userRole,
        @Size(max = 16, message = "Locale is too long")
        String locale,
        Integer limit
) {
}
