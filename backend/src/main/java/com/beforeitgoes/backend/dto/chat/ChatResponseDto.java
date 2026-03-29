package com.beforeitgoes.backend.dto.chat;

public record ChatResponseDto(
        String reply,
        boolean personalized,
        boolean fallback
) {
}
