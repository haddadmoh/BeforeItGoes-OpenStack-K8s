package com.beforeitgoes.backend.dto.chat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ChatMessageDto(
        @Pattern(regexp = "user|assistant", message = "Chat history role must be user or assistant")
        String role,
        @NotBlank(message = "Chat message content is required")
        @Size(max = 2000, message = "Chat message content is too long")
        String content
) {
}
