package com.beforeitgoes.backend.Exceptions;

import com.beforeitgoes.backend.Exceptions.dons_rec_Exceptions.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.dons_rec_Exceptions.UnauthorizedRoleException;
import com.beforeitgoes.backend.dto.common.ApiErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidationException(MethodArgumentNotValidException exception) {
        Map<String, String> errors = new LinkedHashMap<>();

        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            errors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }

        return ResponseEntity.badRequest().body(
                new ApiErrorResponse(
                        HttpStatus.BAD_REQUEST.value(),
                        "Validation failed",
                        "Please correct the highlighted fields.",
                        Instant.now(),
                        errors,
                        null
                )
        );
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleUserNotFound(UserNotFoundException exception) {
        return build(HttpStatus.NOT_FOUND, "User not found", exception.getMessage(), null, null);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleResourceNotFound(ResourceNotFoundException exception) {
        return build(HttpStatus.NOT_FOUND, "Resource not found", exception.getMessage(), null, null);
    }

    @ExceptionHandler(UnauthorizedRoleException.class)
    public ResponseEntity<ApiErrorResponse> handleUnauthorizedRole(UnauthorizedRoleException exception) {
        return build(HttpStatus.FORBIDDEN, "Unauthorized role", exception.getMessage(), null, null);
    }

    @ExceptionHandler(EmailAlreadyUsedException.class)
    public ResponseEntity<ApiErrorResponse> handleEmailAlreadyUsed(EmailAlreadyUsedException exception) {
        return build(HttpStatus.CONFLICT, "Email already used", exception.getMessage(), null, null);
    }

    @ExceptionHandler(PhoneAlreadyUsedException.class)
    public ResponseEntity<ApiErrorResponse> handlePhoneAlreadyUsed(PhoneAlreadyUsedException exception) {
        return build(HttpStatus.CONFLICT, "Phone already used", exception.getMessage(), null, null);
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidCredentials(InvalidCredentialsException exception) {
        Map<String, Object> details = exception.getRemainingAttempts() == null
                ? null
                : Map.of("remainingAttempts", exception.getRemainingAttempts());

        return build(HttpStatus.UNAUTHORIZED, "Invalid credentials", exception.getMessage(), null, details);
    }

    @ExceptionHandler(AccountBlockedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccountBlocked(AccountBlockedException exception) {
        return build(HttpStatus.LOCKED, "Account blocked", exception.getMessage(), null, null);
    }

    @ExceptionHandler(AccountSuspendedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccountSuspended(AccountSuspendedException exception) {
        return build(
                HttpStatus.FORBIDDEN,
                "Email confirmation required",
                exception.getMessage(),
                null,
                Map.of("status", "SUSPENDED")
        );
    }

    @ExceptionHandler(EmailVerificationException.class)
    public ResponseEntity<ApiErrorResponse> handleEmailVerification(EmailVerificationException exception) {
        return build(
                exception.getStatus(),
                "Email confirmation failed",
                exception.getMessage(),
                null,
                Map.of("result", exception.getResult())
        );
    }

    @ExceptionHandler(PasswordResetException.class)
    public ResponseEntity<ApiErrorResponse> handlePasswordReset(PasswordResetException exception) {
        return build(
                exception.getStatus(),
                "Password reset failed",
                exception.getMessage(),
                null,
                Map.of("result", exception.getResult())
        );
    }

    @ExceptionHandler(InvalidCaptchaException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidCaptcha(InvalidCaptchaException exception) {
        return build(HttpStatus.BAD_REQUEST, "Invalid captcha", exception.getMessage(), null, null);
    }

    @ExceptionHandler(InvalidPasswordException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidPassword(InvalidPasswordException exception) {
        return build(HttpStatus.BAD_REQUEST, "Invalid password", exception.getMessage(), null, null);
    }

    @ExceptionHandler(ExternalAuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleExternalAuth(ExternalAuthenticationException exception) {
        return build(HttpStatus.BAD_REQUEST, "External authentication failed", exception.getMessage(), null, null);
    }

    @ExceptionHandler(FaceAuthException.class)
    public ResponseEntity<ApiErrorResponse> handleFaceAuth(FaceAuthException exception) {
        return build(exception.getStatus(), exception.getError(), exception.getMessage(), null, exception.getDetails());
    }

    @ExceptionHandler(FileStorageException.class)
    public ResponseEntity<ApiErrorResponse> handleFileStorage(FileStorageException exception) {
        return build(HttpStatus.BAD_REQUEST, "File upload failed", exception.getMessage(), null, null);
    }

    @ExceptionHandler(ChatUnavailableException.class)
    public ResponseEntity<ApiErrorResponse> handleChatUnavailable(ChatUnavailableException exception) {
        return build(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Chat unavailable",
                "The BeforeItGoes assistant is temporarily unavailable. Please try again in a moment.",
                null,
                null
        );
    }

    @ExceptionHandler(ChatUpstreamException.class)
    public ResponseEntity<ApiErrorResponse> handleChatUpstream(ChatUpstreamException exception) {
        return build(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Chat request failed",
                "The BeforeItGoes assistant is temporarily unavailable. Please try again in a moment.",
                null,
                null
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalArgument(IllegalArgumentException exception) {
        return build(HttpStatus.BAD_REQUEST, "Bad request", exception.getMessage(), null, null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(AccessDeniedException exception) {
        return build(HttpStatus.FORBIDDEN, "Forbidden", "You are not allowed to access this resource.", null, null);
    }

    private ResponseEntity<ApiErrorResponse> build(
            HttpStatus status,
            String error,
            String message,
            Map<String, String> fields,
            Map<String, Object> details
    ) {
        return ResponseEntity.status(status).body(
                new ApiErrorResponse(
                        status.value(),
                        error,
                        message,
                        Instant.now(),
                        fields,
                        details
                )
        );
    }
}
