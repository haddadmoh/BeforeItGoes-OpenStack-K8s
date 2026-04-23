package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.EmailVerificationCode;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.EmailVerificationException;
import com.beforeitgoes.backend.Repositories.EmailVerificationCodeRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class EmailVerificationCodeService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EmailVerificationCodeRepository emailVerificationCodeRepository;
    private final PasswordEncoder passwordEncoder;
    private final int expirationMinutes;
    private final int resendCooldownSeconds;

    public EmailVerificationCodeService(
            EmailVerificationCodeRepository emailVerificationCodeRepository,
            PasswordEncoder passwordEncoder,
            @Value("${beforeitgoes.auth.email-verification-code-expiration-minutes:15}") int expirationMinutes,
            @Value("${beforeitgoes.auth.email-verification-resend-cooldown-seconds:60}") int resendCooldownSeconds
    ) {
        this.emailVerificationCodeRepository = emailVerificationCodeRepository;
        this.passwordEncoder = passwordEncoder;
        this.expirationMinutes = expirationMinutes;
        this.resendCooldownSeconds = resendCooldownSeconds;
    }

    @Transactional
    public IssuedEmailVerificationCode issueForUser(User user) {
        return saveFreshCode(user, null);
    }

    @Transactional
    public IssuedEmailVerificationCode resendForUser(User user) {
        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new EmailVerificationException(
                    HttpStatus.BAD_REQUEST,
                    "ALREADY_VERIFIED",
                    "This email address is already verified."
            );
        }

        EmailVerificationCode existingCode = emailVerificationCodeRepository.findByUser(user).orElse(null);
        if (existingCode != null && existingCode.getLastSentAt() != null) {
            LocalDateTime nextAllowedSendAt = existingCode.getLastSentAt().plusSeconds(resendCooldownSeconds);
            if (nextAllowedSendAt.isAfter(LocalDateTime.now())) {
                throw new EmailVerificationException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "RESEND_COOLDOWN",
                        "Please wait a moment before requesting another verification code."
                );
            }
        }

        return saveFreshCode(user, existingCode);
    }

    public EmailVerificationCode getRequiredForUser(User user) {
        return emailVerificationCodeRepository.findByUser(user)
                .orElseThrow(() -> new EmailVerificationException(
                        HttpStatus.BAD_REQUEST,
                        "INVALID_CODE",
                        "This verification code is invalid."
                ));
    }

    public void ensureValidCode(User user, String rawCode) {
        EmailVerificationCode storedCode = getRequiredForUser(user);

        if (storedCode.isExpired()) {
            emailVerificationCodeRepository.delete(storedCode);
            throw new EmailVerificationException(
                    HttpStatus.GONE,
                    "EXPIRED_CODE",
                    "This verification code has expired. Please request a new one."
            );
        }

        if (!passwordEncoder.matches(rawCode, storedCode.getCodeHash())) {
            storedCode.setAttemptCount((storedCode.getAttemptCount() == null ? 0 : storedCode.getAttemptCount()) + 1);
            emailVerificationCodeRepository.save(storedCode);
            throw new EmailVerificationException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_CODE",
                    "The verification code you entered is invalid."
            );
        }
    }

    public int getExpirationMinutes() {
        return expirationMinutes;
    }

    public int getResendCooldownSeconds() {
        return resendCooldownSeconds;
    }

    @Transactional
    public void deleteByUser(User user) {
        emailVerificationCodeRepository.deleteByUser(user);
    }

    private IssuedEmailVerificationCode saveFreshCode(User user, EmailVerificationCode existingCode) {
        String rawCode = generateNumericCode();
        LocalDateTime now = LocalDateTime.now();
        EmailVerificationCode verificationCode = existingCode == null ? new EmailVerificationCode() : existingCode;

        verificationCode.setUser(user);
        verificationCode.setCodeHash(passwordEncoder.encode(rawCode));
        verificationCode.setExpiresAt(now.plusMinutes(expirationMinutes));
        verificationCode.setLastSentAt(now);
        verificationCode.setAttemptCount(0);

        emailVerificationCodeRepository.save(verificationCode);
        return new IssuedEmailVerificationCode(rawCode, expirationMinutes, resendCooldownSeconds);
    }

    private String generateNumericCode() {
        int value = SECURE_RANDOM.nextInt(1_000_000);
        return "%06d".formatted(value);
    }

    public record IssuedEmailVerificationCode(
            String code,
            int expirationMinutes,
            int resendCooldownSeconds
    ) {
    }
}
