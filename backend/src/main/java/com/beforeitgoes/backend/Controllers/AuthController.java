package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.SignInRequestDto;
import com.beforeitgoes.backend.dto.auth.SignUpRequestDto;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import com.beforeitgoes.backend.security.CustomUserDetails;
import com.beforeitgoes.backend.Services.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponseDto> signUp(@Valid @RequestBody SignUpRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signUp(requestDto));
    }

    @PostMapping("/signin")
    public ResponseEntity<AuthResponseDto> signIn(@Valid @RequestBody SignInRequestDto requestDto) {
        return ResponseEntity.ok(authService.signIn(requestDto));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiMessageResponse> logout(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(authService.logout(currentUser.getUsername()));
    }
}
