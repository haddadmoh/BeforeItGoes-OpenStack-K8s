package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;

import java.time.LocalDateTime;

public record UserResponseDto(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        String city,
        String postalCode,
        Role role,
        Status status,
        LocalDateTime createdAt
) {
}
