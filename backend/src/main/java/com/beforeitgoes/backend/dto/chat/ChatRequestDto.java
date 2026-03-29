package com.beforeitgoes.backend.dto.chat;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ChatRequestDto(
        @NotBlank(message = "Chat message is required")
        @Size(max = 2000, message = "Chat message is too long")
        String message,
        @Valid
        List<ChatMessageDto> history
) {
}
