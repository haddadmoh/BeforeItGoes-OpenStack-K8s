package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.PasswordResetToken;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.AccountBlockedException;
import com.beforeitgoes.backend.Exceptions.EmailVerificationException;
import com.beforeitgoes.backend.Exceptions.InvalidCaptchaException;
import com.beforeitgoes.backend.Exceptions.InvalidCredentialsException;
import com.beforeitgoes.backend.dto.auth.*;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import com.beforeitgoes.backend.Repositories.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 3;
    private static final int REMEMBER_TOKEN_DAYS = 30;
    private static final String FORGOT_PASSWORD_GENERIC_MESSAGE = "If an account exists for this email, a reset link has been sent.";

    private final UserRepository userRepository;
    private final UserAccountService userAccountService;
    private final PasswordEncoder passwordEncoder;
    private final AuthTokenService authTokenService;
    private final EmailVerificationCodeService emailVerificationCodeService;
    private final PasswordResetTokenService passwordResetTokenService;
    private final RecaptchaService recaptchaService;
    private final MailService mailService;
    private final LocalFileStorageService localFileStorageService;
    private final String frontBaseUrl;
    private final String passwordResetPath;

    public AuthService(
            UserRepository userRepository,
            UserAccountService userAccountService,
            PasswordEncoder passwordEncoder,
            AuthTokenService authTokenService,
            EmailVerificationCodeService emailVerificationCodeService,
            PasswordResetTokenService passwordResetTokenService,
            RecaptchaService recaptchaService,
            MailService mailService,
            LocalFileStorageService localFileStorageService,
            @Value("${beforeitgoes.front-base-url:http://localhost:4200}") String frontBaseUrl,
            @Value("${beforeitgoes.auth.password-reset-path:/reset-password}") String passwordResetPath
    ) {
        this.userRepository = userRepository;
        this.userAccountService = userAccountService;
        this.passwordEncoder = passwordEncoder;
        this.authTokenService = authTokenService;
        this.emailVerificationCodeService = emailVerificationCodeService;
        this.passwordResetTokenService = passwordResetTokenService;
        this.recaptchaService = recaptchaService;
        this.mailService = mailService;
        this.localFileStorageService = localFileStorageService;
        this.frontBaseUrl = frontBaseUrl;
        this.passwordResetPath = passwordResetPath;
    }

    @Transactional
    public ApiMessageResponse signUp(SignUpRequestDto requestDto) {
        return signUp(requestDto, null);
    }

    @Transactional
    public ApiMessageResponse signUp(SignUpRequestDto requestDto, MultipartFile photo) {
        if (!requestDto.password().equals(requestDto.confirmPassword())) {
            throw new IllegalArgumentException("Password and confirm password must match.");
        }

        if (!recaptchaService.verifyToken(requestDto.recaptchaToken())) {
            throw new InvalidCaptchaException("Invalid captcha");
        }

        userAccountService.ensureEmailAvailable(requestDto.email(), null);
        userAccountService.ensurePhoneAvailable(requestDto.phone(), null);

        Role role = resolveSignUpRole(requestDto.role());
        validateRoleSpecificData(role, photo);
        OpeningHoursSupport.Schedule schedule = userAccountService.resolveScheduleForRole(
                role,
                requestDto.openingTime(),
                requestDto.closingTime()
        );
        String storedPhotoUrl = isBusinessPhotoRole(role) && localFileStorageService.hasFile(photo)
                ? localFileStorageService.storeBusinessPhoto(photo)
                : userAccountService.normalizeNullable(requestDto.photoUrl());

        User user = User.builder()
                .fullName(userAccountService.normalizeText(requestDto.fullName()))
                .email(userAccountService.normalizeEmail(requestDto.email()))
                .phone(userAccountService.normalizeNullable(requestDto.phone()))
                .address(userAccountService.normalizeNullable(requestDto.address()))
                .city(userAccountService.normalizeNullable(requestDto.city()))
                .postalCode(userAccountService.normalizeNullable(requestDto.postalCode()))
                .openingTime(schedule.openingTime())
                .closingTime(schedule.closingTime())
                .openingHours(userAccountService.formatScheduleRange(schedule.openingTime(), schedule.closingTime()))
                .description(resolveDescription(role, requestDto.description()))
                .photoUrl(resolvePhotoUrl(role, storedPhotoUrl))
                .role(role)
                .status(Status.SUSPENDED)
                .emailVerified(false)
                .failedLoginAttempts(0)
                .localAuthEnabled(true)
                .build();

        userAccountService.setEncodedPassword(user, requestDto.password());
        User savedUser = userAccountService.save(user);

        EmailVerificationCodeService.IssuedEmailVerificationCode issuedCode = emailVerificationCodeService.issueForUser(savedUser);
        mailService.sendEmailVerificationCodeEmail(savedUser, issuedCode.code(), issuedCode.expirationMinutes());

        return new ApiMessageResponse("Your account has been created. Enter the 6-digit verification code sent to your email.");
    }

    public AuthResponseDto signIn(SignInRequestDto requestDto) {
        User user = userRepository.findByEmailIgnoreCase(userAccountService.normalizeEmail(requestDto.email()))
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password.", null));

        userAccountService.ensureStatusActive(user);

        if (!user.hasUsableLocalPassword()) {
            throw new InvalidCredentialsException(
                    "This account uses external sign-in. Continue with one of the available providers.",
                    null
            );
        }

        if (!passwordEncoder.matches(requestDto.password(), user.getPassword())) {
            int attempts = (user.getFailedLoginAttempts() == null ? 0 : user.getFailedLoginAttempts()) + 1;
            user.setFailedLoginAttempts(attempts);

            if (attempts >= MAX_FAILED_ATTEMPTS) {
                userAccountService.blockUser(user);
                userAccountService.save(user);
                throw new AccountBlockedException("Your account has been blocked after 3 failed sign-in attempts.");
            }

            userAccountService.save(user);
            throw new InvalidCredentialsException(
                    "Invalid email or password. " + (MAX_FAILED_ATTEMPTS - attempts) + " attempt(s) remaining before the account is blocked.",
                    MAX_FAILED_ATTEMPTS - attempts
            );
        }

        userAccountService.rotateSession(user);
        userAccountService.save(user);
        String rememberToken = Boolean.TRUE.equals(requestDto.rememberAccount()) ? issueRememberToken(user) : null;
        userAccountService.save(user);
        return authTokenService.issue(user, rememberToken);
    }

    @Transactional
    public AuthResponseDto quickLogin(QuickLoginRequestDto requestDto) {
        User user = userRepository.findById(requestDto.userId())
                .orElseThrow(() -> new InvalidCredentialsException("Session expired, please sign in again.", null));

        userAccountService.ensureStatusActive(user);

        if (user.getRememberTokenHash() == null
                || user.getRememberTokenExpiresAt() == null
                || user.getRememberTokenExpiresAt().isBefore(LocalDateTime.now())
                || !user.getRememberTokenHash().equals(hashRememberToken(requestDto.rememberToken()))) {
            user.setRememberTokenHash(null);
            user.setRememberTokenExpiresAt(null);
            userAccountService.save(user);
            throw new InvalidCredentialsException("Session expired, please sign in again.", null);
        }

        userAccountService.rotateSession(user);
        String nextRememberToken = issueRememberToken(user);
        userAccountService.save(user);
        return authTokenService.issue(user, nextRememberToken);
    }

    @Transactional
    public EmailVerificationResponseDto verifyEmailCode(EmailVerificationCodeRequestDto requestDto) {
        User user = userRepository.findByEmailIgnoreCase(userAccountService.normalizeEmail(requestDto.email()))
                .orElseThrow(() -> new EmailVerificationException(
                        HttpStatus.BAD_REQUEST,
                        "INVALID_CODE",
                        "The verification code you entered is invalid."
                ));

        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            return new EmailVerificationResponseDto(
                    "ALREADY_VERIFIED",
                    "Your email is already verified. You can sign in to BeforeItGoes."
            );
        }

        emailVerificationCodeService.ensureValidCode(user, requestDto.code().trim());

        user.setEmailVerified(true);
        if (user.getStatus() == Status.SUSPENDED) {
            user.setStatus(Status.ACTIVE);
            user.setBlockedAt(null);
            user.setFailedLoginAttempts(0);
        }

        userAccountService.save(user);
        emailVerificationCodeService.deleteByUser(user);

        if (user.getStatus() == Status.BLOCKED) {
            return new EmailVerificationResponseDto(
                    "VERIFIED_BLOCKED",
                    "Your email has been verified, but the account remains blocked. Please contact an administrator."
            );
        }

        return new EmailVerificationResponseDto(
                "VERIFIED",
                "Your email has been confirmed. You can now sign in to BeforeItGoes."
        );
    }

    @Transactional
    public ApiMessageResponse resendVerificationCode(ResendVerificationCodeRequestDto requestDto) {
        User user = userRepository.findByEmailIgnoreCase(userAccountService.normalizeEmail(requestDto.email()))
                .orElse(null);

        if (user == null || Boolean.TRUE.equals(user.getEmailVerified())) {
            return new ApiMessageResponse("If the account is waiting for verification, a new code has been sent.");
        }

        EmailVerificationCodeService.IssuedEmailVerificationCode issuedCode = emailVerificationCodeService.resendForUser(user);
        mailService.sendEmailVerificationCodeEmail(user, issuedCode.code(), issuedCode.expirationMinutes());

        return new ApiMessageResponse("If the account is waiting for verification, a new code has been sent.");
    }

    @Transactional
    public ApiMessageResponse requestPasswordReset(ForgotPasswordRequestDto requestDto) {
        User user = userRepository.findByEmailIgnoreCase(userAccountService.normalizeEmail(requestDto.email()))
                .orElse(null);

        if (user == null || !user.hasUsableLocalPassword() || user.getStatus() != Status.ACTIVE) {
            return new ApiMessageResponse(FORGOT_PASSWORD_GENERIC_MESSAGE);
        }

        PasswordResetToken resetToken = passwordResetTokenService.createForUser(user);
        mailService.sendPasswordResetEmail(
                user,
                buildResetPasswordLink(resetToken.getToken()),
                passwordResetTokenService.getExpirationMinutes()
        );

        return new ApiMessageResponse(FORGOT_PASSWORD_GENERIC_MESSAGE);
    }

    public PasswordResetTokenStatusResponseDto validatePasswordResetToken(String token) {
        passwordResetTokenService.getRequiredValidToken(token);
        return new PasswordResetTokenStatusResponseDto("VALID", "This reset link is valid.");
    }

    @Transactional
    public ApiMessageResponse resetPassword(ResetPasswordRequestDto requestDto) {
        if (!requestDto.password().equals(requestDto.confirmPassword())) {
            throw new IllegalArgumentException("Password and confirm password must match.");
        }

        PasswordResetToken resetToken = passwordResetTokenService.getRequiredValidToken(requestDto.token());
        User user = resetToken.getUser();
        userAccountService.setEncodedPassword(user, requestDto.password());
        user.setFailedLoginAttempts(0);
        userAccountService.save(user);
        passwordResetTokenService.markUsed(resetToken);

        return new ApiMessageResponse("Your password has been updated successfully. You can now sign in.");
    }

    public ApiMessageResponse logout(String email) {
        User user = userAccountService.getRequiredByEmail(email);
        userAccountService.markLogout(user);
        userAccountService.save(user);
        return new ApiMessageResponse("Signed out successfully.");
    }

    private Role resolveSignUpRole(Role requestedRole) {
        if (requestedRole == Role.CLIENT || requestedRole == Role.VENDOR || requestedRole == Role.RECYCLE_PARTNER) {
            return requestedRole;
        }

        throw new IllegalArgumentException("The selected account type is not allowed for self-registration.");
    }

    private void validateRoleSpecificData(Role role, MultipartFile photo) {
        if (!isBusinessPhotoRole(role) && localFileStorageService.hasFile(photo)) {
            throw new IllegalArgumentException("A photo can only be uploaded for vendor or recycle partner accounts.");
        }
    }

    private boolean isBusinessPhotoRole(Role role) {
        return role == Role.VENDOR || role == Role.RECYCLE_PARTNER;
    }

    private String resolveDescription(Role role, String value) {
        if (role == Role.VENDOR || role == Role.RECYCLE_PARTNER) {
            return userAccountService.normalizeNullable(value);
        }

        return null;
    }

    private String resolvePhotoUrl(Role role, String value) {
        if (isBusinessPhotoRole(role)) {
            return userAccountService.normalizeNullable(value);
        }

        return null;
    }

    private String buildResetPasswordLink(String token) {
        return UriComponentsBuilder.fromHttpUrl(frontBaseUrl)
                .path(passwordResetPath)
                .queryParam("token", token)
                .build()
                .toUriString();
    }

    private String issueRememberToken(User user) {
        String rawToken = UUID.randomUUID() + "." + UUID.randomUUID();
        user.setRememberTokenHash(hashRememberToken(rawToken));
        user.setRememberTokenExpiresAt(LocalDateTime.now().plusDays(REMEMBER_TOKEN_DAYS));
        return rawToken;
    }

    private String hashRememberToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }
}
