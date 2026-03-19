package com.beforeitgoes.backend.security.oauth2;

public enum AuthClientApp {
    FRONT,
    ADMIN;

    public static AuthClientApp from(String value) {
        if (value == null || value.isBlank()) {
            return FRONT;
        }

        try {
            return AuthClientApp.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException exception) {
            return FRONT;
        }
    }
}
