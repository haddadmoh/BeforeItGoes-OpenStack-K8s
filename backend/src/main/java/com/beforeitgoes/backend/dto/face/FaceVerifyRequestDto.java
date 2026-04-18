package com.beforeitgoes.backend.dto.face;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record FaceVerifyRequestDto(
        @NotBlank(message = "Email is required.")
        @Email(message = "Please provide a valid email address.")
        String email,
        @NotBlank(message = "A captured face image is required.")
        String imageBase64
) {
}
