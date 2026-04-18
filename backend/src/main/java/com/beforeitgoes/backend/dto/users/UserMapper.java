package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Services.OpeningHoursSupport;

public final class UserMapper {

    private UserMapper() {
    }

    public static User toEntity(UserRequestDto requestDto) {
        User user = mapSharedFields(
                requestDto.fullName(),
                requestDto.email(),
                requestDto.phone(),
                requestDto.address(),
                requestDto.city(),
                requestDto.postalCode(),
                requestDto.role(),
                requestDto.status()
        );
        user.setPassword(requestDto.password());
        return user;
    }

    public static User toEntity(UserUpdateRequestDto requestDto) {
        return mapSharedFields(
                requestDto.fullName(),
                requestDto.email(),
                requestDto.phone(),
                requestDto.address(),
                requestDto.city(),
                requestDto.postalCode(),
                requestDto.role(),
                requestDto.status()
        );
    }

    private static User mapSharedFields(
            String fullName,
            String email,
            String phone,
            String address,
            String city,
            String postalCode,
            com.beforeitgoes.backend.Entities.Role role,
            com.beforeitgoes.backend.Entities.Status status
    ) {
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        user.setAddress(address);
        user.setCity(city);
        user.setPostalCode(postalCode);
        user.setRole(role);
        user.setStatus(status);
        return user;
    }

    public static UserResponseDto toResponseDto(User user) {
        return new UserResponseDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getCity(),
                user.getPostalCode(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt()
        );
    }

    public static UserListResponseDto toListResponseDto(User user) {
        return new UserListResponseDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getBlockedAt(),
                user.getLastLoginAt()
        );
    }

    public static UserDetailsResponseDto toDetailsResponseDto(User user) {
        OpeningHoursSupport.Schedule schedule = OpeningHoursSupport.resolveEffectiveSchedule(
                user.getOpeningTime(),
                user.getClosingTime(),
                user.getOpeningHours()
        );

        return new UserDetailsResponseDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getCity(),
                user.getPostalCode(),
                OpeningHoursSupport.formatTime(schedule.openingTime()),
                OpeningHoursSupport.formatTime(schedule.closingTime()),
                user.getDescription(),
                user.getPhotoUrl(),
                user.getRole(),
                user.getStatus(),
                user.getFailedLoginAttempts(),
                user.getCreatedAt(),
                user.getUpdatedAt(),
                user.getBlockedAt(),
                user.getLastLoginAt()
        );
    }

    public static UserProfileResponseDto toProfileResponseDto(User user) {
        return toProfileResponseDto(user, java.util.List.of());
    }

    public static UserProfileResponseDto toProfileResponseDto(
            User user,
            java.util.List<LinkedAuthProviderResponseDto> linkedProviders
    ) {
        OpeningHoursSupport.Schedule schedule = OpeningHoursSupport.resolveEffectiveSchedule(
                user.getOpeningTime(),
                user.getClosingTime(),
                user.getOpeningHours()
        );

        return new UserProfileResponseDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress(),
                user.getCity(),
                user.getPostalCode(),
                OpeningHoursSupport.formatTime(schedule.openingTime()),
                OpeningHoursSupport.formatTime(schedule.closingTime()),
                user.getDescription(),
                user.getPhotoUrl(),
                user.getRole(),
                user.getStatus(),
                user.hasUsableLocalPassword(),
                linkedProviders,
                Boolean.TRUE.equals(user.getFaceEnrolled()),
                user.getFaceEnrolledAt(),
                user.getFaceLastVerifiedAt(),
                user.getFaceDisabledAt(),
                user.getCreatedAt(),
                user.getUpdatedAt(),
                user.getBlockedAt(),
                user.getLastLoginAt()
        );
    }

    public static PublicDirectoryUserResponseDto toPublicDirectoryResponseDto(User user) {
        OpeningHoursSupport.Schedule schedule = OpeningHoursSupport.resolveEffectiveSchedule(
                user.getOpeningTime(),
                user.getClosingTime(),
                user.getOpeningHours()
        );

        return new PublicDirectoryUserResponseDto(
                user.getId(),
                user.getFullName(),
                user.getPhone(),
                user.getAddress(),
                user.getCity(),
                user.getPostalCode(),
                OpeningHoursSupport.formatTime(schedule.openingTime()),
                OpeningHoursSupport.formatTime(schedule.closingTime()),
                user.getDescription(),
                user.getPhotoUrl(),
                user.getRole()
        );
    }
}
