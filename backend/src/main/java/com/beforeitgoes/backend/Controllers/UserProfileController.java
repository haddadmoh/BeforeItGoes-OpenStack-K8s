package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import com.beforeitgoes.backend.dto.users.ChangePasswordRequestDto;
import com.beforeitgoes.backend.dto.users.UserProfileResponseDto;
import com.beforeitgoes.backend.dto.users.UserProfileUpdateFormDataDto;
import com.beforeitgoes.backend.dto.users.UserProfileUpdateRequestDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import com.beforeitgoes.backend.Services.LocalFileStorageService;
import com.beforeitgoes.backend.Services.UserProfileService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users/me")
public class UserProfileController {

    private final UserProfileService userProfileService;
    private final LocalFileStorageService localFileStorageService;

    public UserProfileController(UserProfileService userProfileService, LocalFileStorageService localFileStorageService) {
        this.userProfileService = userProfileService;
        this.localFileStorageService = localFileStorageService;
    }

    @GetMapping
    public ResponseEntity<UserProfileResponseDto> getCurrentUser(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(userProfileService.getCurrentUserProfile(currentUser.getUsername()));
    }

    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UserProfileResponseDto> updateCurrentUser(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UserProfileUpdateRequestDto requestDto
    ) {
        return ResponseEntity.ok(userProfileService.updateCurrentUserProfile(currentUser.getUsername(), requestDto));
    }

    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserProfileResponseDto> updateCurrentUserWithFile(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @ModelAttribute UserProfileUpdateFormDataDto dto
    ) {
        String resolvedPhotoUrl = localFileStorageService.hasFile(dto.getPhoto())
                ? localFileStorageService.storeVendorPhoto(dto.getPhoto())
                : dto.getPhotoUrl();
        return ResponseEntity.ok(userProfileService.updateCurrentUserProfile(
                currentUser.getUsername(), dto.toRequestDto(resolvedPhotoUrl)));
    }

    @PutMapping("/change-password")
    public ResponseEntity<ApiMessageResponse> changePassword(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody ChangePasswordRequestDto requestDto
    ) {
        userProfileService.changePassword(currentUser.getUsername(), requestDto);
        return ResponseEntity.ok(new ApiMessageResponse("Password updated successfully."));
    }

    @PutMapping("/deactivate")
    public ResponseEntity<ApiMessageResponse> deactivateCurrentUser(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        userProfileService.deactivateCurrentUser(currentUser.getUsername());
        return ResponseEntity.ok(new ApiMessageResponse("Your account has been blocked successfully."));
    }
}
