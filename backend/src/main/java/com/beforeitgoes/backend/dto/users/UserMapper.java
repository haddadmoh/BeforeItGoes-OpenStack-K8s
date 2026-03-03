package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.User;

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
}
