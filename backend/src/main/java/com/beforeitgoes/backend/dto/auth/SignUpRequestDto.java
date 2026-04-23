package com.beforeitgoes.backend.dto.auth;

import com.beforeitgoes.backend.Entities.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SignUpRequestDto(
        @NotBlank(message = "Full name is required")
        @Size(min = 3, max = 120, message = "Full name must contain between 3 and 120 characters")
        String fullName,
        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 190, message = "Email is too long")
        String email,
        @Pattern(
                regexp = "^$|^[+0-9()\\-\\s]{8,20}$",
                message = "Phone number must contain only digits, spaces or + - ( )"
        )
        String phone,
        @Size(max = 255, message = "Address must contain at most 255 characters")
        String address,
        @Size(max = 120, message = "City must contain at most 120 characters")
        String city,
        @Pattern(
                regexp = "^$|^[A-Za-z0-9\\-\\s]{3,12}$",
                message = "Postal code must contain between 3 and 12 valid characters"
        )
        String postalCode,
        @Pattern(
                regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$",
                message = "Opening time must use the HH:mm format"
        )
        String openingTime,
        @Pattern(
                regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$",
                message = "Closing time must use the HH:mm format"
        )
        String closingTime,
        @Size(max = 1500, message = "Description must contain at most 1500 characters")
        String description,
        @Pattern(
                regexp = "^$|^https?://.+$",
                message = "Photo URL must start with http:// or https://"
        )
        @Size(max = 500, message = "Photo URL must contain at most 500 characters")
        String photoUrl,
        @NotBlank(message = "Captcha validation is required")
        String recaptchaToken,
        @NotNull(message = "Account type is required")
        Role role,
        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must contain between 8 and 72 characters")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                message = "Password must contain at least one uppercase letter, one lowercase letter and one number"
        )
        String password,
        @NotBlank(message = "Confirm password is required")
        String confirmPassword
) {
}
