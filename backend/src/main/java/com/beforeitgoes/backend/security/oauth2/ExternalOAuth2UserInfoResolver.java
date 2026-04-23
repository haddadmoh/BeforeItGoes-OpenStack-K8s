package com.beforeitgoes.backend.security.oauth2;

import com.beforeitgoes.backend.Exceptions.ExternalAuthenticationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class ExternalOAuth2UserInfoResolver {

    private final RestClient restClient;

    public ExternalOAuth2UserInfoResolver() {
        this.restClient = RestClient.builder()
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    public ExternalOAuth2UserInfo resolve(String registrationId, OAuth2User principal, String accessToken) {
        Map<String, Object> attributes = principal.getAttributes();
        String providerUserId = firstNonBlank(attributes, "sub", "id", "user_id", "oid");

        if (providerUserId == null) {
            throw new ExternalAuthenticationException("The external provider did not return a stable user identifier.");
        }

        String email = firstNonBlank(attributes, "email", "preferred_username", "upn");
        boolean emailVerified = false;

        if (principal instanceof OidcUser oidcUser) {
            email = firstNonBlank(oidcUser.getClaims(), "email", "preferred_username", "upn");
            Object verifiedClaim = oidcUser.getClaims().get("email_verified");
            emailVerified = !(verifiedClaim instanceof Boolean verified) || verified;
        }

        if ("github".equalsIgnoreCase(registrationId)) {
            GithubEmail githubEmail = resolveGithubEmail(accessToken);
            if (githubEmail != null) {
                email = githubEmail.email();
                emailVerified = githubEmail.verified();
            }
        }

        if (email == null && "apple".equalsIgnoreCase(registrationId)) {
            email = firstNonBlank(attributes, "email");
            emailVerified = email != null;
        }

        String fullName = firstNonBlank(attributes, "name", "login", "preferred_username");
        if (fullName == null && email != null) {
            fullName = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        }

        return new ExternalOAuth2UserInfo(
                registrationId.toLowerCase(),
                providerUserId,
                email,
                emailVerified,
                fullName == null ? registrationId + " user" : fullName
        );
    }

    private GithubEmail resolveGithubEmail(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            return null;
        }

        GithubEmail[] emails = restClient.get()
                .uri("https://api.github.com/user/emails")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .body(GithubEmail[].class);

        if (emails == null || emails.length == 0) {
            return null;
        }

        return List.of(emails).stream()
                .filter(GithubEmail::verified)
                .sorted((left, right) -> Boolean.compare(right.primary(), left.primary()))
                .findFirst()
                .orElse(null);
    }

    private String firstNonBlank(Map<String, Object> attributes, String... keys) {
        for (String key : keys) {
            Object value = attributes.get(key);
            if (value instanceof String text && !text.isBlank()) {
                return text.trim();
            }
            if (value != null && !(value instanceof String)) {
                String text = String.valueOf(value).trim();
                if (!text.isBlank()) {
                    return text;
                }
            }
        }

        return null;
    }

    private record GithubEmail(String email, boolean primary, boolean verified) {
    }
}
