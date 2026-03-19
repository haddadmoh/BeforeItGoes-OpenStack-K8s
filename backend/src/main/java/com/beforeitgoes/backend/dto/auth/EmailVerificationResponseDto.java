package com.beforeitgoes.backend.dto.auth;

public record EmailVerificationResponseDto(
        String result,
        String message
) {
}
