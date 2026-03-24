package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.EmailVerificationResponseDto;
import com.beforeitgoes.backend.dto.auth.RecaptchaConfigResponseDto;
import com.beforeitgoes.backend.dto.auth.SignUpFormDataDto;
import com.beforeitgoes.backend.dto.auth.SignInRequestDto;
import com.beforeitgoes.backend.dto.auth.SignUpRequestDto;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import com.beforeitgoes.backend.security.CustomUserDetails;
import com.beforeitgoes.backend.Services.AuthService;
import com.beforeitgoes.backend.Services.RecaptchaService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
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

    @PostMapping(value = "/signup", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiMessageResponse> signUp(@Valid @RequestBody SignUpRequestDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signUp(requestDto));
    }

    @PostMapping(value = "/signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiMessageResponse> signUpMultipart(@Valid @ModelAttribute SignUpFormDataDto requestDto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signUp(requestDto.toRequestDto(null), requestDto.getPhoto()));
    }

    @PostMapping("/signin")
    public ResponseEntity<AuthResponseDto> signIn(@Valid @RequestBody SignInRequestDto requestDto) {
        return ResponseEntity.ok(authService.signIn(requestDto));
    }

    @GetMapping("/recaptcha-config")
    public ResponseEntity<RecaptchaConfigResponseDto> getRecaptchaConfig() {
        return ResponseEntity.ok(new RecaptchaConfigResponseDto(recaptchaService.getSiteKey()));
    }

    @GetMapping("/confirm-email")
    public ResponseEntity<EmailVerificationResponseDto> confirmEmail(@RequestParam String token) {
        return ResponseEntity.ok(authService.confirmEmail(token));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiMessageResponse> logout(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(authService.logout(currentUser.getUsername()));
    }
}
