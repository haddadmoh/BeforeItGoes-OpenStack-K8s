package com.beforeitgoes.backend.dto.assistant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AssistantChatMessageDto(
        @Pattern(regexp = "user|assistant", message = "History role must be user or assistant")
        String role,
        @NotBlank(message = "History message content is required")
        @Size(max = 2000, message = "History message content is too long")
        String content
) {
}
