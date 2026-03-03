package com.beforeitgoes.backend.dto.users;

import com.beforeitgoes.backend.Entities.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static User toEntity(UserRequestDto requestDto) {
        User user = new User();
        user.setFullName(requestDto.fullName());
        user.setEmail(requestDto.email());
        user.setPassword(requestDto.password());
        user.setPhone(requestDto.phone());
        user.setAddress(requestDto.address());
        user.setCity(requestDto.city());
        user.setPostalCode(requestDto.postalCode());
        user.setRole(requestDto.role());
        user.setStatus(requestDto.status());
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
