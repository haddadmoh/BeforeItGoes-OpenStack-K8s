package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.EmailVerificationResponseDto;
import com.beforeitgoes.backend.dto.auth.EmailVerificationCodeRequestDto;
import com.beforeitgoes.backend.dto.auth.ForgotPasswordRequestDto;
import com.beforeitgoes.backend.dto.auth.PasswordResetTokenStatusResponseDto;
import com.beforeitgoes.backend.dto.auth.QuickLoginRequestDto;
import com.beforeitgoes.backend.dto.auth.RecaptchaConfigResponseDto;
import com.beforeitgoes.backend.dto.auth.ResendVerificationCodeRequestDto;
import com.beforeitgoes.backend.dto.auth.ResetPasswordRequestDto;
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

    @PostMapping("/quick-login")
    public ResponseEntity<AuthResponseDto> quickLogin(@Valid @RequestBody QuickLoginRequestDto requestDto) {
        return ResponseEntity.ok(authService.quickLogin(requestDto));
    }

    @GetMapping("/recaptcha-config")
    public ResponseEntity<RecaptchaConfigResponseDto> getRecaptchaConfig() {
        return ResponseEntity.ok(new RecaptchaConfigResponseDto(recaptchaService.getSiteKey()));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<EmailVerificationResponseDto> verifyEmail(@Valid @RequestBody EmailVerificationCodeRequestDto requestDto) {
        return ResponseEntity.ok(authService.verifyEmailCode(requestDto));
    }

    @PostMapping("/resend-verification-code")
    public ResponseEntity<ApiMessageResponse> resendVerificationCode(@Valid @RequestBody ResendVerificationCodeRequestDto requestDto) {
        return ResponseEntity.ok(authService.resendVerificationCode(requestDto));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiMessageResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequestDto requestDto) {
        return ResponseEntity.ok(authService.requestPasswordReset(requestDto));
    }

    @GetMapping("/reset-password/validate")
    public ResponseEntity<PasswordResetTokenStatusResponseDto> validateResetPasswordToken(@RequestParam String token) {
        return ResponseEntity.ok(authService.validatePasswordResetToken(token));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiMessageResponse> resetPassword(@Valid @RequestBody ResetPasswordRequestDto requestDto) {
        return ResponseEntity.ok(authService.resetPassword(requestDto));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiMessageResponse> logout(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(authService.logout(currentUser.getUsername()));
    }
}
