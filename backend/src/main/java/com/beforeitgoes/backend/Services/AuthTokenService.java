package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import com.beforeitgoes.backend.security.JwtService;
import org.springframework.stereotype.Service;

@Service
public class AuthTokenService {

    private final JwtService jwtService;

    public AuthTokenService(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    public AuthResponseDto issue(User user) {
        return issue(user, null);
    }

    public AuthResponseDto issue(User user, String rememberToken) {
        CustomUserDetails userDetails = new CustomUserDetails(user);
        String token = jwtService.generateToken(userDetails, user.getCurrentSessionId());

        return new AuthResponseDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getCurrentSessionId(),
                token,
                jwtService.getExpirationInMs(),
                jwtService.extractExpiration(token),
                rememberToken,
                user.getPhotoUrl()
        );
    }
}
