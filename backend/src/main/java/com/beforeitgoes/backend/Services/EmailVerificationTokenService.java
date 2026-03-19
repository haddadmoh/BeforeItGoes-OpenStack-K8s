package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.EmailVerificationToken;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.EmailVerificationException;
import com.beforeitgoes.backend.Repositories.EmailVerificationTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class EmailVerificationTokenService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final int expirationHours;

    public EmailVerificationTokenService(
            EmailVerificationTokenRepository emailVerificationTokenRepository,
            @Value("${beforeitgoes.auth.email-confirmation-expiration-hours:24}") int expirationHours
    ) {
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
        this.expirationHours = expirationHours;
    }

    @Transactional
    public EmailVerificationToken createForUser(User user) {
        emailVerificationTokenRepository.deleteByUser(user);

        EmailVerificationToken token = EmailVerificationToken.builder()
                .token(generateSecureToken())
                .user(user)
                .expiryDateTime(LocalDateTime.now().plusHours(expirationHours))
                .build();

        return emailVerificationTokenRepository.save(token);
    }

    public EmailVerificationToken getRequiredByToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new EmailVerificationException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_TOKEN",
                    "This confirmation link is invalid."
            );
        }

        return emailVerificationTokenRepository.findByToken(rawToken.trim())
                .orElseThrow(() -> new EmailVerificationException(
                        HttpStatus.BAD_REQUEST,
                        "INVALID_TOKEN",
                        "This confirmation link is invalid."
                ));
    }

    public boolean isExpired(EmailVerificationToken token) {
        return token.isExpired();
    }

    public int getExpirationHours() {
        return expirationHours;
    }

    @Transactional
    public void delete(EmailVerificationToken token) {
        emailVerificationTokenRepository.delete(token);
    }

    private String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
