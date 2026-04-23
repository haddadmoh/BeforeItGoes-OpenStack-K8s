package com.beforeitgoes.backend.dto.face;

import java.time.LocalDateTime;

public record FaceStatusResponseDto(
        boolean faceEnrolled,
        LocalDateTime faceEnrolledAt,
        LocalDateTime faceLastVerifiedAt,
        LocalDateTime faceDisabledAt
) {
}
