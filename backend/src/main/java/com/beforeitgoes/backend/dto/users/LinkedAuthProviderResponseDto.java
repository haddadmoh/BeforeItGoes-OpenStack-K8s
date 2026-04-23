package com.beforeitgoes.backend.dto.users;

import java.time.LocalDateTime;

public record LinkedAuthProviderResponseDto(
        String provider,
        String providerEmail,
        LocalDateTime linkedAt,
        LocalDateTime lastLoginAt
) {
}
