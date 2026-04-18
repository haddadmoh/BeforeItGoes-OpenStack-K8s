package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.Services.FaceAuthService;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.face.FaceImageRequestDto;
import com.beforeitgoes.backend.dto.face.FaceOperationResponseDto;
import com.beforeitgoes.backend.dto.face.FaceStatusResponseDto;
import com.beforeitgoes.backend.dto.face.FaceVerifyRequestDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/face")
public class FaceAuthController {

    private final FaceAuthService faceAuthService;

    public FaceAuthController(FaceAuthService faceAuthService) {
        this.faceAuthService = faceAuthService;
    }

    @PostMapping("/enroll")
    public ResponseEntity<FaceOperationResponseDto> enroll(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody FaceImageRequestDto requestDto
    ) {
        return ResponseEntity.ok(faceAuthService.enroll(currentUser.getUsername(), requestDto));
    }

    @PostMapping("/re-enroll")
    public ResponseEntity<FaceOperationResponseDto> reEnroll(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody FaceImageRequestDto requestDto
    ) {
        return ResponseEntity.ok(faceAuthService.reEnroll(currentUser.getUsername(), requestDto));
    }

    @PostMapping("/verify")
    public ResponseEntity<AuthResponseDto> verify(@Valid @RequestBody FaceVerifyRequestDto requestDto) {
        return ResponseEntity.ok(faceAuthService.verifyAndSignIn(requestDto));
    }

    @GetMapping("/status")
    public ResponseEntity<FaceStatusResponseDto> status(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(faceAuthService.getStatus(currentUser.getUsername()));
    }

    @DeleteMapping
    public ResponseEntity<FaceOperationResponseDto> disable(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(faceAuthService.disable(currentUser.getUsername()));
    }
}
