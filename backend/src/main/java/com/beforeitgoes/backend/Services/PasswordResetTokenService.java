package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.PasswordResetToken;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.PasswordResetException;
import com.beforeitgoes.backend.Repositories.PasswordResetTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class PasswordResetTokenService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final int expirationMinutes;

    public PasswordResetTokenService(
            PasswordResetTokenRepository passwordResetTokenRepository,
            @Value("${beforeitgoes.auth.password-reset-expiration-minutes:60}") int expirationMinutes
    ) {
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.expirationMinutes = expirationMinutes;
    }

    @Transactional
    public PasswordResetToken createForUser(User user) {
        passwordResetTokenRepository.deleteByUser(user);

        PasswordResetToken token = PasswordResetToken.builder()
                .token(generateSecureToken())
                .user(user)
                .expiresAt(LocalDateTime.now().plusMinutes(expirationMinutes))
                .build();

        return passwordResetTokenRepository.save(token);
    }

    public PasswordResetToken getRequiredValidToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new PasswordResetException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "This reset link is invalid.");
        }

        PasswordResetToken token = passwordResetTokenRepository.findByToken(rawToken.trim())
                .orElseThrow(() -> new PasswordResetException(
                        HttpStatus.BAD_REQUEST,
                        "INVALID_TOKEN",
                        "This reset link is invalid."
                ));

        if (token.isUsed()) {
            throw new PasswordResetException(
                    HttpStatus.BAD_REQUEST,
                    "USED_TOKEN",
                    "This reset link has already been used."
            );
        }

        if (token.isExpired()) {
            throw new PasswordResetException(
                    HttpStatus.GONE,
                    "EXPIRED_TOKEN",
                    "This reset link has expired. Please request a new one."
            );
        }

        return token;
    }

    public int getExpirationMinutes() {
        return expirationMinutes;
    }

    @Transactional
    public void markUsed(PasswordResetToken token) {
        token.setUsedAt(LocalDateTime.now());
        passwordResetTokenRepository.save(token);
    }

    private String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
