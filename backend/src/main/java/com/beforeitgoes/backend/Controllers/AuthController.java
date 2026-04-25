package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.RecaptchaConfigResponseDto;
import com.beforeitgoes.backend.dto.auth.SignInRequestDto;
import com.beforeitgoes.backend.dto.auth.SignUpFormDataDto;
import com.beforeitgoes.backend.dto.auth.SignUpRequestDto;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import com.beforeitgoes.backend.security.CustomUserDetails;
import com.beforeitgoes.backend.Services.AuthService;
import com.beforeitgoes.backend.Services.RecaptchaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final RecaptchaService recaptchaService;

    public AuthController(AuthService authService, RecaptchaService recaptchaService) {
        this.authService = authService;
        this.recaptchaService = recaptchaService;
    }

    @GetMapping("/recaptcha-config")
    public ResponseEntity<RecaptchaConfigResponseDto> getRecaptchaConfig() {
        return ResponseEntity.ok(new RecaptchaConfigResponseDto(recaptchaService.getSiteKey()));
    }

    @PostMapping(value = "/signup", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiMessageResponse> signUp(@Valid @RequestBody SignUpRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signUp(requestDto));
    }

    @PostMapping(value = "/signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiMessageResponse> signUpWithFile(@Valid @ModelAttribute SignUpFormDataDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.signUp(dto.toRequestDto(null), dto.getPhoto()));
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
