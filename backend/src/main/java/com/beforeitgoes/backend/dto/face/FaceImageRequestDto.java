package com.beforeitgoes.backend.dto.face;

import jakarta.validation.constraints.NotBlank;

public record FaceImageRequestDto(
        @NotBlank(message = "A captured face image is required.")
        String imageBase64
) {
}
