package com.beforeitgoes.backend.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationInMs;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration}") long expirationInMs
    ) {
        this.signingKey = Keys.hmacShaKeyFor(resolveSecret(secret));
        this.expirationInMs = expirationInMs;
    }

    public String generateToken(CustomUserDetails userDetails, String sessionId) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", userDetails.getRole().name());
        claims.put("userId", userDetails.getId());
        claims.put("sessionId", sessionId);

        Instant now = Instant.now();
        Instant expiration = now.plusMillis(expirationInMs);

        return Jwts.builder()
                .claims(claims)
                .subject(userDetails.getUsername())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiration))
                .signWith(signingKey)
                .compact();
    }

    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    public Instant extractExpiration(String token) {
        return extractAllClaims(token).getExpiration().toInstant();
    }

    public Instant extractIssuedAt(String token) {
        return extractAllClaims(token).getIssuedAt().toInstant();
    }

    public String extractSessionId(String token) {
        return extractAllClaims(token).get("sessionId", String.class);
    }

    public boolean isTokenValid(String token, CustomUserDetails userDetails) {
        return extractUsername(token).equalsIgnoreCase(userDetails.getUsername())
                && extractExpiration(token).isAfter(Instant.now());
    }

    public long getExpirationInMs() {
        return expirationInMs;
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private byte[] resolveSecret(String secret) {
        if (secret.matches("^[A-Za-z0-9+/=]+$")) {
            try {
                byte[] decoded = Decoders.BASE64.decode(secret);
                if (decoded.length >= 32) {
                    return decoded;
                }
            } catch (IllegalArgumentException ignored) {
            }
        }

        byte[] plainBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (plainBytes.length >= 32) {
            return plainBytes;
        }

        return (secret + "-beforeitgoes-beforeitgoes-beforeitgoes").getBytes(StandardCharsets.UTF_8);
    }
}
