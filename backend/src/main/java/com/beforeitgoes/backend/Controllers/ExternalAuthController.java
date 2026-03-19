package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.Services.ExternalAuthService;
import com.beforeitgoes.backend.dto.auth.ExternalAuthProviderResponseDto;
import com.beforeitgoes.backend.security.oauth2.AuthClientApp;
import com.beforeitgoes.backend.security.oauth2.HttpCookieOAuth2AuthorizationRequestRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/auth/external")
public class ExternalAuthController {

    private final ExternalAuthService externalAuthService;
    private final HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;

    public ExternalAuthController(
            ExternalAuthService externalAuthService,
            HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository
    ) {
        this.externalAuthService = externalAuthService;
        this.authorizationRequestRepository = authorizationRequestRepository;
    }

    @GetMapping("/providers")
    public List<ExternalAuthProviderResponseDto> getProviders(
            HttpServletRequest request,
            @RequestParam(name = "app", defaultValue = "front") String app
    ) {
        return externalAuthService.getAvailableProviders(request, app);
    }

    @GetMapping("/{registrationId}")
    public void authorize(
            @PathVariable String registrationId,
            @RequestParam(name = "app", defaultValue = "front") String app,
            HttpServletRequest request,
            HttpServletResponse response
    ) throws IOException {
        if (!externalAuthService.isProviderConfigured(registrationId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This external provider is not configured.");
        }

        authorizationRequestRepository.saveTargetApp(response, AuthClientApp.from(app));
        response.sendRedirect(request.getContextPath() + "/oauth2/authorization/" + registrationId);
    }
}
