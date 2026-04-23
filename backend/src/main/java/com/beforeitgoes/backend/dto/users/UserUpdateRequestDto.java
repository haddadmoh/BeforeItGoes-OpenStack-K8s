package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record UserUpdateRequestDto(
        @NotBlank(message = "Full name is required")
        String fullName,
        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,
        String phone,
        String address,
        String city,
        String postalCode,
        @NotNull(message = "Role is required")
        Role role,
        @NotNull(message = "Status is required")
        Status status
) {
}
