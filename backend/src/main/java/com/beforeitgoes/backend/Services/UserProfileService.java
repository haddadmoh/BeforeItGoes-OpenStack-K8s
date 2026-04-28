package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Repositories.UserAuthProviderRepository;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.InvalidPasswordException;
import com.beforeitgoes.backend.dto.users.ChangePasswordRequestDto;
import com.beforeitgoes.backend.dto.users.LinkedAuthProviderResponseDto;
import com.beforeitgoes.backend.dto.users.UserMapper;
import com.beforeitgoes.backend.dto.users.UserProfileResponseDto;
import com.beforeitgoes.backend.dto.users.UserProfileUpdateRequestDto;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class UserProfileService {

    private final UserAccountService userAccountService;
    private final PasswordEncoder passwordEncoder;
    private final UserAuthProviderRepository userAuthProviderRepository;
    private final LocalFileStorageService localFileStorageService;

    public UserProfileService(
            UserAccountService userAccountService,
            PasswordEncoder passwordEncoder,
            UserAuthProviderRepository userAuthProviderRepository,
            LocalFileStorageService localFileStorageService
    ) {
        this.userAccountService = userAccountService;
        this.passwordEncoder = passwordEncoder;
        this.userAuthProviderRepository = userAuthProviderRepository;
        this.localFileStorageService = localFileStorageService;
    }

    public UserProfileResponseDto getCurrentUserProfile(String email) {
        User user = userAccountService.getRequiredByEmail(email);
        return UserMapper.toProfileResponseDto(user, linkedProviders(user.getId()));
    }

    public UserProfileResponseDto updateCurrentUserProfile(String email, UserProfileUpdateRequestDto requestDto) {
        return updateCurrentUserProfile(email, requestDto, null);
    }

    public UserProfileResponseDto updateCurrentUserProfile(String email, UserProfileUpdateRequestDto requestDto, MultipartFile photo) {
        User user = userAccountService.getRequiredByEmail(email);
        userAccountService.ensureStatusActive(user);
        userAccountService.ensureEmailAvailable(requestDto.email(), user.getId());
        userAccountService.ensurePhoneAvailable(requestDto.phone(), user.getId());

        UserProfileUpdateRequestDto resolvedRequest = resolveProfileRequest(user, requestDto, photo);
        userAccountService.applyProfileUpdate(user, resolvedRequest);

        User savedUser = userAccountService.save(user);
        return UserMapper.toProfileResponseDto(savedUser, linkedProviders(savedUser.getId()));
    }

    public void changePassword(String email, ChangePasswordRequestDto requestDto) {
        User user = userAccountService.getRequiredByEmail(email);
        userAccountService.ensureStatusActive(user);

        if (!user.hasUsableLocalPassword()) {
            throw new IllegalArgumentException(
                    "This account currently uses external sign-in only. Add a local password is not supported yet."
            );
        }

        if (!passwordEncoder.matches(requestDto.oldPassword(), user.getPassword())) {
            throw new InvalidPasswordException();
        }
        if (!requestDto.newPassword().equals(requestDto.confirmPassword())) {
            throw new IllegalArgumentException("New password and confirm password must match.");
        }
        if (requestDto.oldPassword().equals(requestDto.newPassword())) {
            throw new IllegalArgumentException("New password must be different from the current password.");
        }

        userAccountService.setEncodedPassword(user, requestDto.newPassword());
        userAccountService.save(user);
    }

    public void deactivateCurrentUser(String email) {
        User user = userAccountService.getRequiredByEmail(email);
        userAccountService.blockUser(user);
        userAccountService.save(user);
    }

    private List<LinkedAuthProviderResponseDto> linkedProviders(Long userId) {
        return userAuthProviderRepository.findAllByUserIdOrderByLinkedAtAsc(userId).stream()
                .map(provider -> new LinkedAuthProviderResponseDto(
                        provider.getProvider(),
                        provider.getProviderEmail(),
                        provider.getLinkedAt(),
                        provider.getLastLoginAt()
                ))
                .toList();
    }

    private UserProfileUpdateRequestDto resolveProfileRequest(User user, UserProfileUpdateRequestDto requestDto, MultipartFile photo) {
        if (user.getRole() != Role.VENDOR && user.getRole() != Role.RECYCLE_PARTNER && localFileStorageService.hasFile(photo)) {
            throw new IllegalArgumentException("Only vendor and recycle partner accounts can upload a profile photo.");
        }

        String photoUrl = (user.getRole() == Role.VENDOR || user.getRole() == Role.RECYCLE_PARTNER) && localFileStorageService.hasFile(photo)
                ? localFileStorageService.storeBusinessPhoto(photo, user.getId())
                : requestDto.photoUrl();

        if (user.getRole() == Role.CLIENT) {
            return new UserProfileUpdateRequestDto(
                    requestDto.fullName(),
                    requestDto.email(),
                    requestDto.phone(),
                    requestDto.address(),
                    requestDto.city(),
                    requestDto.postalCode(),
                    null,
                    null,
                    null,
                    null
            );
        }

        if (user.getRole() == Role.RECYCLE_PARTNER) {
            return new UserProfileUpdateRequestDto(
                    requestDto.fullName(),
                    requestDto.email(),
                    requestDto.phone(),
                    requestDto.address(),
                    requestDto.city(),
                    requestDto.postalCode(),
                    requestDto.openingTime(),
                    requestDto.closingTime(),
                    requestDto.description(),
                    photoUrl
            );
        }

        return new UserProfileUpdateRequestDto(
                requestDto.fullName(),
                requestDto.email(),
                requestDto.phone(),
                requestDto.address(),
                requestDto.city(),
                requestDto.postalCode(),
                requestDto.openingTime(),
                requestDto.closingTime(),
                requestDto.description(),
                photoUrl
        );
    }
}
