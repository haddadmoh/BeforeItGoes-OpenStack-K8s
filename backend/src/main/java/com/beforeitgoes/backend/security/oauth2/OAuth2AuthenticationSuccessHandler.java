package com.beforeitgoes.backend.security.oauth2;

import com.beforeitgoes.backend.Config.OAuth2AppProperties;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Exceptions.ExternalAuthenticationException;
import com.beforeitgoes.backend.Services.ExternalAuthService;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final ExternalAuthService externalAuthService;
    private final OAuth2AuthorizedClientService authorizedClientService;
    private final HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;
    private final OAuth2AppProperties appProperties;

    public OAuth2AuthenticationSuccessHandler(
            ExternalAuthService externalAuthService,
            ObjectProvider<OAuth2AuthorizedClientService> authorizedClientServiceProvider,
            HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository,
            OAuth2AppProperties appProperties
    ) {
        this.externalAuthService = externalAuthService;
        this.authorizedClientService = authorizedClientServiceProvider.getIfAvailable();
        this.authorizationRequestRepository = authorizationRequestRepository;
        this.appProperties = appProperties;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        AuthClientApp targetApp = authorizationRequestRepository.loadTargetApp(request);

        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
            OAuth2AuthorizedClient authorizedClient = authorizedClientService == null
                    ? null
                    : authorizedClientService.loadAuthorizedClient(
                            oauthToken.getAuthorizedClientRegistrationId(),
                            oauthToken.getName()
                    );

            String accessToken = authorizedClient == null ? null : authorizedClient.getAccessToken().getTokenValue();
            AuthResponseDto authResponse = externalAuthService.authenticateExternalUser(oauthToken, accessToken);

            if (targetApp == AuthClientApp.ADMIN && authResponse.role() != Role.ADMIN) {
                redirect(request, response, targetUrl(targetApp) + "#error=admin_access_denied");
                return;
            }

            redirect(
                    request,
                    response,
                    targetUrl(targetApp) + "#token=" + encode(authResponse.token()) + "&provider="
                            + encode(oauthToken.getAuthorizedClientRegistrationId())
            );
        } catch (ExternalAuthenticationException exception) {
            redirect(
                    request,
                    response,
                    targetUrl(targetApp) + "#error=external_auth_failed&message=" + encode(exception.getMessage())
            );
        } finally {
            authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);
            clearAuthenticationAttributes(request);
        }
    }

    private String targetUrl(AuthClientApp targetApp) {
        return targetApp == AuthClientApp.ADMIN ? appProperties.getAdminCallbackUrl() : appProperties.getFrontCallbackUrl();
    }

    private void redirect(HttpServletRequest request, HttpServletResponse response, String targetUrl) throws IOException {
        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
