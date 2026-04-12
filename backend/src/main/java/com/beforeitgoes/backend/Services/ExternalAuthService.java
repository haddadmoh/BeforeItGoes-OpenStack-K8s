package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.UserAuthProvider;
import com.beforeitgoes.backend.Exceptions.ExternalAuthenticationException;
import com.beforeitgoes.backend.Repositories.UserAuthProviderRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.ExternalAuthProviderResponseDto;
import com.beforeitgoes.backend.security.oauth2.ExternalOAuth2UserInfo;
import com.beforeitgoes.backend.security.oauth2.ExternalOAuth2UserInfoResolver;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class ExternalAuthService {

    private final ClientRegistrationRepository clientRegistrationRepository;
    private final ExternalOAuth2UserInfoResolver userInfoResolver;
    private final UserRepository userRepository;
    private final UserAuthProviderRepository userAuthProviderRepository;
    private final UserAccountService userAccountService;
    private final AuthTokenService authTokenService;

    public ExternalAuthService(
            ObjectProvider<ClientRegistrationRepository> clientRegistrationRepositoryProvider,
            ExternalOAuth2UserInfoResolver userInfoResolver,
            UserRepository userRepository,
            UserAuthProviderRepository userAuthProviderRepository,
            UserAccountService userAccountService,
            AuthTokenService authTokenService
    ) {
        this.clientRegistrationRepository = clientRegistrationRepositoryProvider.getIfAvailable();
        this.userInfoResolver = userInfoResolver;
        this.userRepository = userRepository;
        this.userAuthProviderRepository = userAuthProviderRepository;
        this.userAccountService = userAccountService;
        this.authTokenService = authTokenService;
    }

    public List<ExternalAuthProviderResponseDto> getAvailableProviders(HttpServletRequest request, String app) {
        List<ExternalAuthProviderResponseDto> providers = new ArrayList<>();

        if (clientRegistrationRepository == null) {
            return providers;
        }

        if (!(clientRegistrationRepository instanceof Iterable<?> iterable)) {
            return providers;
        }

        for (Object candidate : iterable) {
            if (candidate instanceof ClientRegistration registration) {
                String authorizationUrl = ServletUriComponentsBuilder.fromRequestUri(request)
                        .replacePath(request.getContextPath() + "/api/auth/external/" + registration.getRegistrationId())
                        .replaceQuery("app=" + app.toLowerCase(Locale.ROOT))
                        .build()
                        .toUriString();

                providers.add(new ExternalAuthProviderResponseDto(
                        registration.getRegistrationId(),
                        labelFor(registration.getRegistrationId()),
                        authorizationUrl
                ));
            }
        }

        return providers;
    }

    public boolean isProviderConfigured(String registrationId) {
        if (clientRegistrationRepository == null) {
            return false;
        }

        return registration(registrationId).isPresent();
    }

    public AuthResponseDto authenticateExternalUser(OAuth2AuthenticationToken authentication, String accessToken) {
        String registrationId = authentication.getAuthorizedClientRegistrationId();
        ExternalOAuth2UserInfo externalUser = userInfoResolver.resolve(
                registrationId,
                authentication.getPrincipal(),
                accessToken
        );

        UserAuthProvider existingProvider = userAuthProviderRepository
                .findByProviderAndProviderUserId(externalUser.provider(), externalUser.providerUserId())
                .orElse(null);

        User user;
        if (existingProvider != null) {
            user = existingProvider.getUser();
            userAccountService.ensureStatusActive(user);
            userAccountService.ensureExternalAuthAllowed(user);
            updateProvider(existingProvider, externalUser);
            userAuthProviderRepository.save(existingProvider);
        } else {
            String normalizedEmail = userAccountService.normalizeEmail(externalUser.email());
            if (normalizedEmail == null) {
                throw new ExternalAuthenticationException(
                        "The external provider did not return a usable email address for this account."
                );
            }

            user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                    .map(existingUser -> linkExistingUser(existingUser, externalUser, normalizedEmail))
                    .orElseGet(() -> createExternalUser(externalUser, normalizedEmail));
        }

        userAccountService.markLoginSuccess(user);
        userAccountService.save(user);
        return authTokenService.issue(user);
    }

    private User linkExistingUser(User user, ExternalOAuth2UserInfo externalUser, String normalizedEmail) {
        userAccountService.ensureStatusActive(user);
        userAccountService.ensureExternalAuthAllowed(user);

        if (!externalUser.emailVerified()) {
            throw new ExternalAuthenticationException(
                    "A local account already uses this email address. Use a provider that returns a verified email to link it."
            );
        }

        UserAuthProvider provider = new UserAuthProvider();
        provider.setUser(user);
        provider.setProvider(externalUser.provider());
        provider.setProviderUserId(externalUser.providerUserId());
        provider.setProviderEmail(normalizedEmail);
        provider.setLastLoginAt(LocalDateTime.now());
        userAuthProviderRepository.save(provider);
        return user;
    }

    private User createExternalUser(ExternalOAuth2UserInfo externalUser, String normalizedEmail) {
        User user = new User();
        user.setFullName(userAccountService.normalizeText(externalUser.fullName()));
        user.setEmail(normalizedEmail);
        user.setRole(Role.CLIENT);
        user.setStatus(Status.ACTIVE);
        user.setEmailVerified(true);
        user.setFailedLoginAttempts(0);
        user.setPassword(null);
        user.setLocalAuthEnabled(false);
        user = userAccountService.save(user);

        UserAuthProvider provider = new UserAuthProvider();
        provider.setUser(user);
        provider.setProvider(externalUser.provider());
        provider.setProviderUserId(externalUser.providerUserId());
        provider.setProviderEmail(normalizedEmail);
        provider.setLastLoginAt(LocalDateTime.now());
        userAuthProviderRepository.save(provider);

        return user;
    }

    private void updateProvider(UserAuthProvider provider, ExternalOAuth2UserInfo externalUser) {
        provider.setProviderEmail(userAccountService.normalizeEmail(externalUser.email()));
        provider.setLastLoginAt(LocalDateTime.now());
    }

    private Optional<ClientRegistration> registration(String registrationId) {
        ClientRegistration registration = clientRegistrationRepository.findByRegistrationId(registrationId);
        return Optional.ofNullable(registration);
    }

    private String labelFor(String registrationId) {
        return switch (registrationId.toLowerCase(Locale.ROOT)) {
            case "google" -> "Google";
            case "github" -> "GitHub";
            case "microsoft", "azure", "azuread" -> "Microsoft";
            case "linkedin" -> "LinkedIn";
            case "facebook" -> "Facebook";
            case "apple" -> "Apple";
            default -> Character.toUpperCase(registrationId.charAt(0)) + registrationId.substring(1);
        };
    }
}
