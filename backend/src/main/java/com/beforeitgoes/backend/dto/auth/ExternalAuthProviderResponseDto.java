package com.beforeitgoes.backend.dto.auth;

public record ExternalAuthProviderResponseDto(
        String registrationId,
        String label,
        String authorizationUrl
) {
}
