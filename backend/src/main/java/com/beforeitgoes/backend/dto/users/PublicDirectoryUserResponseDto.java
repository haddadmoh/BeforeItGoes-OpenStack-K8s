package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.Role;

public record PublicDirectoryUserResponseDto(
        Long id,
        String fullName,
        String phone,
        String address,
        String city,
        String postalCode,
        String openingTime,
        String closingTime,
        String description,
        String photoUrl,
        Role role
) {
}
