package com.beforeitgoes.backend.dto.auth;

public record PasswordResetTokenStatusResponseDto(
        String result,
        String message
) {
}
