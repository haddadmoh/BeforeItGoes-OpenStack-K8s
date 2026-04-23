package com.beforeitgoes.backend.security.oauth2;

import com.beforeitgoes.backend.Config.OAuth2AppProperties;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
public class OAuth2AuthenticationFailureHandler extends SimpleUrlAuthenticationFailureHandler {

    private final HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;
    private final OAuth2AppProperties appProperties;

    public OAuth2AuthenticationFailureHandler(
            HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository,
            OAuth2AppProperties appProperties
    ) {
        this.authorizationRequestRepository = authorizationRequestRepository;
        this.appProperties = appProperties;
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException, ServletException {
        AuthClientApp targetApp = authorizationRequestRepository.loadTargetApp(request);
        authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);

        String targetUrl = (targetApp == AuthClientApp.ADMIN ? appProperties.getAdminCallbackUrl() : appProperties.getFrontCallbackUrl())
                + "#error=external_auth_failed&message=" + URLEncoder.encode(exception.getLocalizedMessage(), StandardCharsets.UTF_8);

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
