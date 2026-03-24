package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;

import java.time.LocalDateTime;

public record UserDetailsResponseDto(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        String city,
        String postalCode,
        String openingTime,
        String closingTime,
        String description,
        String photoUrl,
        Role role,
        Status status,
        Integer failedLoginAttempts,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime blockedAt,
        LocalDateTime lastLoginAt
) {
}
