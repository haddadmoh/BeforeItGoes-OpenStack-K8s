package com.beforeitgoes.backend.dto.users;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequestDto(
        @NotBlank(message = "Old password is required")
        String oldPassword,
        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 72, message = "New password must contain between 8 and 72 characters")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                message = "New password must contain at least one uppercase letter, one lowercase letter and one number"
        )
        String newPassword,
        @NotBlank(message = "Confirm password is required")
        String confirmPassword
) {
}
