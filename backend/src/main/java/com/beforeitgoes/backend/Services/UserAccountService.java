package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.AccountBlockedException;
import com.beforeitgoes.backend.Exceptions.AccountSuspendedException;
import com.beforeitgoes.backend.Exceptions.EmailAlreadyUsedException;
import com.beforeitgoes.backend.Exceptions.ExternalAuthenticationException;
import com.beforeitgoes.backend.Exceptions.PhoneAlreadyUsedException;
import com.beforeitgoes.backend.Exceptions.UserNotFoundException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.users.UserProfileUpdateRequestDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Locale;

@Service
public class UserAccountService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserAccountService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User getRequiredById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
    }

    public User getRequiredByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() -> new UserNotFoundException("User not found for email " + email));
    }

    public void ensureStatusActive(User user) {
        if (user.getStatus() == Status.SUSPENDED) {
            throw new AccountSuspendedException(
                "Your account is pending email confirmation. Please check your inbox and click the confirmation link.");
        }
        if (user.getStatus() != Status.ACTIVE) {
            throw new AccountBlockedException("This account is blocked. Please contact an administrator.");
        }
    }

    public void ensureExternalAuthAllowed(User user) {
        if (user.isAdminLocalOnly()) {
            throw new ExternalAuthenticationException("Administrator accounts must sign in with local credentials.");
        }
    }

    public void ensureEmailAvailable(String email, Long excludedUserId) {
        String normalizedEmail = normalizeEmail(email);
        boolean exists = excludedUserId == null
                ? userRepository.existsByEmailIgnoreCase(normalizedEmail)
                : userRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, excludedUserId);

        if (exists) {
            throw new EmailAlreadyUsedException(normalizedEmail);
        }
    }

    public void ensurePhoneAvailable(String phone, Long excludedUserId) {
        String normalizedPhone = normalizeNullable(phone);
        if (normalizedPhone == null) {
            return;
        }

        boolean exists = excludedUserId == null
                ? userRepository.existsByPhone(normalizedPhone)
                : userRepository.existsByPhoneAndIdNot(normalizedPhone, excludedUserId);

        if (exists) {
            throw new PhoneAlreadyUsedException();
        }
    }

    public void applyProfileUpdate(User user, UserProfileUpdateRequestDto requestDto) {
        user.setFullName(normalizeText(requestDto.fullName()));
        user.setEmail(normalizeEmail(requestDto.email()));
        user.setPhone(normalizeNullable(requestDto.phone()));
        user.setAddress(normalizeNullable(requestDto.address()));
        user.setCity(normalizeNullable(requestDto.city()));
        user.setPostalCode(normalizeNullable(requestDto.postalCode()));
        if (requestDto.openingTime() != null && !requestDto.openingTime().isBlank())
            user.setOpeningTime(LocalTime.parse(requestDto.openingTime()));
        if (requestDto.closingTime() != null && !requestDto.closingTime().isBlank())
            user.setClosingTime(LocalTime.parse(requestDto.closingTime()));
        if (requestDto.description() != null)
            user.setDescription(requestDto.description().isBlank() ? null : requestDto.description().trim());
        if (requestDto.photoUrl() != null && !requestDto.photoUrl().isBlank())
            user.setPhotoUrl(requestDto.photoUrl());
    }

    public void setEncodedPassword(User user, String rawPassword) {
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setLocalAuthEnabled(true);
    }

    public void markLoginSuccess(User user) {
        user.setFailedLoginAttempts(0);
        user.setLastLoginAt(LocalDateTime.now());
    }

    public void markLogout(User user) {
        user.setLastLogoutAt(LocalDateTime.now());
    }

    public void blockUser(User user) {
        user.setStatus(Status.BLOCKED);
        user.setBlockedAt(LocalDateTime.now());
    }

    public void unblockUser(User user) {
        user.setStatus(Status.ACTIVE);
        user.setBlockedAt(null);
        user.setFailedLoginAttempts(0);
    }

    public User save(User user) {
        return userRepository.save(user);
    }

    public String normalizeEmail(String value) {
        return value == null ? null : value.trim().toLowerCase(Locale.ROOT);
    }

    public String normalizeText(String value) {
        return value == null ? null : value.trim();
    }

    public String normalizeNullable(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}