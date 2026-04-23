package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Config.FaceAuthProperties;
import com.beforeitgoes.backend.Exceptions.FaceAuthException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
public class FaceVerificationAttemptLimiter {

    private final int maxAttempts;
    private final Duration window;
    private final ConcurrentHashMap<String, ConcurrentLinkedDeque<Instant>> attempts = new ConcurrentHashMap<>();

    public FaceVerificationAttemptLimiter(FaceAuthProperties properties) {
        this.maxAttempts = Math.max(1, properties.verifyAttemptLimit());
        this.window = Duration.ofMinutes(Math.max(1, properties.verifyAttemptWindowMinutes()));
    }

    public void checkAllowed(String identity) {
        String normalizedIdentity = normalizeIdentity(identity);
        Instant now = Instant.now();
        ConcurrentLinkedDeque<Instant> windowAttempts = attempts.computeIfAbsent(normalizedIdentity, ignored -> new ConcurrentLinkedDeque<>());
        prune(windowAttempts, now);

        if (windowAttempts.size() < maxAttempts) {
            cleanupIfEmpty(normalizedIdentity, windowAttempts);
            return;
        }

        Instant oldestAttempt = windowAttempts.peekFirst();
        long retryAfterSeconds = oldestAttempt == null
                ? window.toSeconds()
                : Math.max(1L, Duration.between(now, oldestAttempt.plus(window)).getSeconds());

        throw new FaceAuthException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many Face ID attempts",
                "Too many Face ID verification attempts were made for this account. Please wait a few minutes or sign in with your password.",
                Map.of("retryAfterSeconds", retryAfterSeconds)
        );
    }

    public void recordFailure(String identity) {
        String normalizedIdentity = normalizeIdentity(identity);
        Instant now = Instant.now();
        ConcurrentLinkedDeque<Instant> windowAttempts = attempts.computeIfAbsent(normalizedIdentity, ignored -> new ConcurrentLinkedDeque<>());
        prune(windowAttempts, now);
        windowAttempts.addLast(now);
    }

    public void reset(String identity) {
        attempts.remove(normalizeIdentity(identity));
    }

    private void prune(ConcurrentLinkedDeque<Instant> windowAttempts, Instant now) {
        Instant cutoff = now.minus(window);
        Instant oldestAttempt = windowAttempts.peekFirst();

        while (oldestAttempt != null && oldestAttempt.isBefore(cutoff)) {
            windowAttempts.pollFirst();
            oldestAttempt = windowAttempts.peekFirst();
        }
    }

    private void cleanupIfEmpty(String identity, ConcurrentLinkedDeque<Instant> windowAttempts) {
        if (windowAttempts.isEmpty()) {
            attempts.remove(identity, windowAttempts);
        }
    }

    private String normalizeIdentity(String identity) {
        return identity == null ? "anonymous" : identity.trim().toLowerCase(Locale.ROOT);
    }
}
