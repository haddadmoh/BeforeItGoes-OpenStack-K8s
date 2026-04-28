package com.beforeitgoes.backend.dto.auth;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;

import java.time.Instant;

public record AuthResponseDto(
        Long userId,
        String fullName,
        String email,
        Role role,
        Status status,
        String sessionId,
        String token,
        long expiresInMs,
        Instant expiresAt,
        String rememberToken,
        String photoUrl
) {
}
