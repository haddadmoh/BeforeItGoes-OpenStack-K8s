package com.beforeitgoes.backend.dto.users;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequestDto(
        @NotBlank(message = "Old password is required")
        String oldPassword,
        @NotBlank(message = "New password is required")
        @Size(min = 8, message = "New password must contain at least 8 characters")
        String newPassword,
        @NotBlank(message = "Confirm password is required")
        String confirmPassword
) {
}
