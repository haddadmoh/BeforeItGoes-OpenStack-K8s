package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;

import java.time.LocalDateTime;

public record UserListResponseDto(
        Long id,
        String fullName,
        String email,
        Role role,
        Status status,
        LocalDateTime createdAt,
        LocalDateTime blockedAt,
        LocalDateTime lastLoginAt
) {
}
