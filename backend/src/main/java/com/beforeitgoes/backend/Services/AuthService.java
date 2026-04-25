package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import java.time.LocalTime;
import com.beforeitgoes.backend.Exceptions.AccountBlockedException;
import com.beforeitgoes.backend.Exceptions.InvalidCredentialsException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.auth.SignInRequestDto;
import com.beforeitgoes.backend.dto.auth.SignUpRequestDto;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 3;

    private final UserRepository userRepository;
    private final UserAccountService userAccountService;
    private final PasswordEncoder passwordEncoder;
    private final AuthTokenService authTokenService;

    public AuthService(
            UserRepository userRepository,
            UserAccountService userAccountService,
            PasswordEncoder passwordEncoder,
            AuthTokenService authTokenService
    ) {
        this.userRepository = userRepository;
        this.userAccountService = userAccountService;
        this.passwordEncoder = passwordEncoder;
        this.authTokenService = authTokenService;
    }

    public AuthResponseDto signUp(SignUpRequestDto requestDto) {
        if (!requestDto.password().equals(requestDto.confirmPassword())) {
            throw new IllegalArgumentException("Password and confirm password must match.");
        }

        userAccountService.ensureEmailAvailable(requestDto.email(), null);
        userAccountService.ensurePhoneAvailable(requestDto.phone(), null);

        Role role = (requestDto.role() != null &&
                (requestDto.role() == Role.VENDOR || requestDto.role() == Role.CLIENT))
                ? requestDto.role() : Role.CLIENT;

        User.UserBuilder builder = User.builder()
                .fullName(userAccountService.normalizeText(requestDto.fullName()))
                .email(userAccountService.normalizeEmail(requestDto.email()))
                .phone(userAccountService.normalizeNullable(requestDto.phone()))
                .address(userAccountService.normalizeNullable(requestDto.address()))
                .city(userAccountService.normalizeNullable(requestDto.city()))
                .postalCode(userAccountService.normalizeNullable(requestDto.postalCode()))
                .role(role)
                .status(Status.ACTIVE)
                .failedLoginAttempts(0)
                .localAuthEnabled(true);

        if (requestDto.description() != null && !requestDto.description().isBlank())
            builder.description(requestDto.description().trim());
        if (requestDto.photoUrl() != null && !requestDto.photoUrl().isBlank())
            builder.photoUrl(requestDto.photoUrl());
        if (requestDto.openingTime() != null && !requestDto.openingTime().isBlank())
            builder.openingTime(LocalTime.parse(requestDto.openingTime()));
        if (requestDto.closingTime() != null && !requestDto.closingTime().isBlank())
            builder.closingTime(LocalTime.parse(requestDto.closingTime()));

        User user = builder.build();

        userAccountService.setEncodedPassword(user, requestDto.password());
        User savedUser = userAccountService.save(user);
        userAccountService.markLoginSuccess(savedUser);
        savedUser = userAccountService.save(savedUser);

        return buildAuthResponse(savedUser);
    }

    public AuthResponseDto signIn(SignInRequestDto requestDto) {
        User user = userRepository.findByEmailIgnoreCase(userAccountService.normalizeEmail(requestDto.email()))
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password.", null));

        if (user.getStatus() != Status.ACTIVE) {
            throw new AccountBlockedException("This account is blocked. Please contact an administrator.");
        }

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

    public ApiMessageResponse logout(String email) {
        User user = userAccountService.getRequiredByEmail(email);
        userAccountService.markLogout(user);
        userAccountService.save(user);
        return new ApiMessageResponse("Signed out successfully.");
    }

    private AuthResponseDto buildAuthResponse(User user) {
        return authTokenService.issue(user);
    }
}