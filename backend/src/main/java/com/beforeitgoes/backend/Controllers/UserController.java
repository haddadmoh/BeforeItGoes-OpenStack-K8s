package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.Exceptions.InvalidPasswordException;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Services.IUserService;
import com.beforeitgoes.backend.dto.users.ChangePasswordRequestDto;
import com.beforeitgoes.backend.dto.users.UserMapper;
import com.beforeitgoes.backend.dto.users.UserRequestDto;
import com.beforeitgoes.backend.dto.users.UserResponseDto;
import com.beforeitgoes.backend.dto.users.UserUpdateRequestDto;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final IUserService userService;
    private final PasswordEncoder passwordEncoder;

    public UserController(IUserService userService, PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping
    public ResponseEntity<UserResponseDto> createUser(@Valid @RequestBody UserRequestDto requestDto) {
        User createdUser = userService.ajouterUtilisateur(UserMapper.toEntity(requestDto));
        URI location = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(createdUser.getId())
                .toUri();

        return ResponseEntity.created(location).body(UserMapper.toResponseDto(createdUser));
    }

    @GetMapping
    public ResponseEntity<List<UserResponseDto>> getUsers() {
        List<UserResponseDto> users = userService.recupererTousLesUtilisateurs()
                .stream()
                .map(UserMapper::toResponseDto)
                .toList();

        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDto> getUserById(@PathVariable Long id) {
        User user = userService.recupererUtilisateurParId(id);
        return ResponseEntity.ok(UserMapper.toResponseDto(user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponseDto> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequestDto requestDto
    ) {
        User updatedUser = userService.modifierUtilisateur(id, UserMapper.toEntity(requestDto));
        return ResponseEntity.ok(UserMapper.toResponseDto(updatedUser));
    }

    @PutMapping("/{id}/change-password")
    public ResponseEntity<Void> changePassword(
            @PathVariable Long id,
            @Valid @RequestBody ChangePasswordRequestDto requestDto
    ) {
        User user = userService.recupererUtilisateurParId(id);

        if (!passwordEncoder.matches(requestDto.oldPassword(), user.getPassword())) {
            throw new InvalidPasswordException();
        }

        if (!requestDto.newPassword().equals(requestDto.confirmPassword())) {
            throw new IllegalArgumentException("New password and confirm password must match");
        }

        userService.updatePassword(id, passwordEncoder.encode(requestDto.newPassword()));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.recupererUtilisateurParId(id);
        userService.supprimerUtilisateur(id);
        return ResponseEntity.noContent().build();
    }
}
