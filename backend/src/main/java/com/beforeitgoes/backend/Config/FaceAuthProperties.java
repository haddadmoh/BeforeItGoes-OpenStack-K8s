package com.beforeitgoes.backend.Config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "beforeitgoes.face-auth")
public record FaceAuthProperties(
        String baseUrl,
        int verifyAttemptLimit,
        int verifyAttemptWindowMinutes
) {
}
