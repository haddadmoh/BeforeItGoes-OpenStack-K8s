package com.beforeitgoes.backend.dto.assistant;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AssistantChatRequestDto(
        @NotBlank(message = "Assistant message is required")
        @Size(max = 2000, message = "Assistant message is too long")
        String message,
        @Size(max = 255, message = "Current route is too long")
        String currentRoute,
        @Size(max = 32, message = "User role is too long")
        String userRole,
        @Size(max = 16, message = "Locale is too long")
        String locale,
        @Valid
        List<AssistantChatMessageDto> history
) {
}
