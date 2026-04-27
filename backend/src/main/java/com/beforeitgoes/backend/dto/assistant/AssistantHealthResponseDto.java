package com.beforeitgoes.backend.dto.assistant;

public record AssistantHealthResponseDto(
        String status,
        boolean fallbackAvailable,
        boolean remoteEnabled
) {
}
