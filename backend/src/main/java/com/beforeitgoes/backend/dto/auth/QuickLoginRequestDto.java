package com.beforeitgoes.backend.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record QuickLoginRequestDto(
        @NotNull(message = "User id is required")
        Long userId,
        @NotBlank(message = "Remember token is required")
        String rememberToken
) {
}
