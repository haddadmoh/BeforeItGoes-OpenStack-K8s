package com.beforeitgoes.backend.dto.face;

import java.time.LocalDateTime;

public record FaceOperationResponseDto(
        String message,
        boolean faceEnrolled,
        LocalDateTime faceEnrolledAt,
        LocalDateTime faceLastVerifiedAt,
        LocalDateTime faceDisabledAt
) {
}
