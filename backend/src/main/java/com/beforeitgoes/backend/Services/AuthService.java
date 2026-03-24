package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.EmailVerificationToken;
import com.beforeitgoes.backend.Exceptions.AccountBlockedException;
import com.beforeitgoes.backend.Exceptions.EmailVerificationException;
import com.beforeitgoes.backend.Exceptions.InvalidCaptchaException;
import com.beforeitgoes.backend.Exceptions.InvalidCredentialsException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.EmailVerificationResponseDto;
import com.beforeitgoes.backend.dto.auth.SignInRequestDto;
import com.beforeitgoes.backend.dto.auth.SignUpRequestDto;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 3;

    private final UserRepository userRepository;
    private final UserAccountService userAccountService;
    private final PasswordEncoder passwordEncoder;
    private final AuthTokenService authTokenService;
    private final EmailVerificationTokenService emailVerificationTokenService;
    private final RecaptchaService recaptchaService;
    private final MailService mailService;
    private final LocalFileStorageService localFileStorageService;
    private final String frontBaseUrl;
    private final String emailConfirmationPath;

    public AuthService(
            UserRepository userRepository,
            UserAccountService userAccountService,
            PasswordEncoder passwordEncoder,
            AuthTokenService authTokenService,
            EmailVerificationTokenService emailVerificationTokenService,
            RecaptchaService recaptchaService,
            MailService mailService,
            LocalFileStorageService localFileStorageService,
            @Value("${beforeitgoes.front-base-url:http://localhost:4200}") String frontBaseUrl,
            @Value("${beforeitgoes.auth.email-confirmation-path:/auth/verify-email}") String emailConfirmationPath
    ) {
        this.userRepository = userRepository;
        this.userAccountService = userAccountService;
        this.passwordEncoder = passwordEncoder;
        this.authTokenService = authTokenService;
        this.emailVerificationTokenService = emailVerificationTokenService;
        this.recaptchaService = recaptchaService;
        this.mailService = mailService;
        this.localFileStorageService = localFileStorageService;
        this.frontBaseUrl = frontBaseUrl;
        this.emailConfirmationPath = emailConfirmationPath;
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
        String storedPhotoUrl = role == Role.VENDOR && localFileStorageService.hasFile(photo)
                ? localFileStorageService.storeVendorPhoto(photo)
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
                .failedLoginAttempts(0)
                .localAuthEnabled(true)
                .build();

        userAccountService.setEncodedPassword(user, requestDto.password());
        User savedUser = userAccountService.save(user);
        EmailVerificationToken verificationToken = emailVerificationTokenService.createForUser(savedUser);

        mailService.sendAccountConfirmationEmail(
                savedUser,
                buildConfirmationLink(verificationToken.getToken()),
                emailVerificationTokenService.getExpirationHours()
        );

        return new ApiMessageResponse("Your account has been created. Please check your email to confirm your account.");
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

        userAccountService.markLoginSuccess(user);
        userAccountService.save(user);
        return buildAuthResponse(user);
    }

    @Transactional
    public EmailVerificationResponseDto confirmEmail(String token) {
        EmailVerificationToken verificationToken = emailVerificationTokenService.getRequiredByToken(token);

        if (emailVerificationTokenService.isExpired(verificationToken)) {
            emailVerificationTokenService.delete(verificationToken);
            throw new EmailVerificationException(
                    HttpStatus.GONE,
                    "EXPIRED_TOKEN",
                    "This confirmation link has expired. Please request a new one."
            );
        }

        User user = verificationToken.getUser();
        user.setStatus(Status.ACTIVE);
        user.setBlockedAt(null);
        user.setFailedLoginAttempts(0);
        userAccountService.save(user);
        emailVerificationTokenService.delete(verificationToken);

        return new EmailVerificationResponseDto(
                "VERIFIED",
                "Your email has been confirmed. You can now sign in to BeforeItGoes."
        );
    }

    public ApiMessageResponse logout(String email) {
        User user = userAccountService.getRequiredByEmail(email);
        userAccountService.markLogout(user);
        userAccountService.save(user);
        return new ApiMessageResponse("Signed out successfully.");
    }

    private AuthResponseDto buildAuthResponse(User user) {
        return authTokenService.issue(user);
    }

    private Role resolveSignUpRole(Role requestedRole) {
        if (requestedRole == Role.CLIENT || requestedRole == Role.VENDOR || requestedRole == Role.RECYCLE_PARTNER) {
            return requestedRole;
        }

        throw new IllegalArgumentException("The selected account type is not allowed for self-registration.");
    }

    private void validateRoleSpecificData(Role role, MultipartFile photo) {
        if (role != Role.VENDOR && localFileStorageService.hasFile(photo)) {
            throw new IllegalArgumentException("A photo can only be uploaded for vendor accounts.");
        }
    }

    private String resolveDescription(Role role, String value) {
        if (role == Role.VENDOR || role == Role.RECYCLE_PARTNER) {
            return userAccountService.normalizeNullable(value);
        }

        return null;
    }

    private String resolvePhotoUrl(Role role, String value) {
        if (role == Role.VENDOR) {
            return userAccountService.normalizeNullable(value);
        }

        return null;
    }

    private String buildConfirmationLink(String token) {
        // The email points to the Angular route so users land on a branded page that calls the backend confirmation endpoint.
        return UriComponentsBuilder.fromHttpUrl(frontBaseUrl)
                .path(emailConfirmationPath)
                .queryParam("token", token)
                .build()
                .toUriString();
    }
}
