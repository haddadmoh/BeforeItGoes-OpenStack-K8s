package com.beforeitgoes.backend.security.oauth2;

public record ExternalOAuth2UserInfo(
        String provider,
        String providerUserId,
        String email,
        boolean emailVerified,
        String fullName
) {
}
