package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.FaceAuthException;
import com.beforeitgoes.backend.Exceptions.UserNotFoundException;
import com.beforeitgoes.backend.dto.auth.AuthResponseDto;
import com.beforeitgoes.backend.dto.face.FaceImageRequestDto;
import com.beforeitgoes.backend.dto.face.FaceOperationResponseDto;
import com.beforeitgoes.backend.dto.face.FaceStatusResponseDto;
import com.beforeitgoes.backend.dto.face.FaceVerifyRequestDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class FaceAuthService {

    private static final Logger logger = LoggerFactory.getLogger(FaceAuthService.class);

    private final FaceAuthClient faceAuthClient;
    private final UserAccountService userAccountService;
    private final AuthTokenService authTokenService;
    private final FaceVerificationAttemptLimiter faceVerificationAttemptLimiter;

    public FaceAuthService(
            FaceAuthClient faceAuthClient,
            UserAccountService userAccountService,
            AuthTokenService authTokenService,
            FaceVerificationAttemptLimiter faceVerificationAttemptLimiter
    ) {
        this.faceAuthClient = faceAuthClient;
        this.userAccountService = userAccountService;
        this.authTokenService = authTokenService;
        this.faceVerificationAttemptLimiter = faceVerificationAttemptLimiter;
    }

    @Transactional
    public FaceOperationResponseDto enroll(String authenticatedEmail, FaceImageRequestDto requestDto) {
        User user = userAccountService.getRequiredByEmail(authenticatedEmail);
        userAccountService.ensureStatusActive(user);
        ensureFaceAuthAllowed(user);

        String normalizedImage = normalizeImageBase64(requestDto.imageBase64());
        FaceAuthClient.FaceEnrollmentResult result = faceAuthClient.enroll(resolveFaceServiceUserId(user), normalizedImage);

        LocalDateTime now = LocalDateTime.now();
        user.setFaceEnrolled(true);
        user.setFaceEnrolledAt(now);
        user.setFaceDisabledAt(null);
        userAccountService.save(user);

        logger.info("Face ID enrollment succeeded for userId={} email={} model={}", user.getId(), user.getEmail(), result.modelName());

        return new FaceOperationResponseDto(
                "Face ID is now enabled for your account. You can still use your password any time.",
                true,
                user.getFaceEnrolledAt(),
                user.getFaceLastVerifiedAt(),
                user.getFaceDisabledAt()
        );
    }

    @Transactional
    public FaceOperationResponseDto reEnroll(String authenticatedEmail, FaceImageRequestDto requestDto) {
        User user = userAccountService.getRequiredByEmail(authenticatedEmail);
        userAccountService.ensureStatusActive(user);
        ensureFaceAuthAllowed(user);

        String normalizedImage = normalizeImageBase64(requestDto.imageBase64());
        FaceAuthClient.FaceEnrollmentResult result = faceAuthClient.enroll(resolveFaceServiceUserId(user), normalizedImage);

        LocalDateTime now = LocalDateTime.now();
        user.setFaceEnrolled(true);
        user.setFaceEnrolledAt(now);
        user.setFaceDisabledAt(null);
        userAccountService.save(user);

        logger.info("Face ID re-enrollment succeeded for userId={} email={} model={}", user.getId(), user.getEmail(), result.modelName());

        return new FaceOperationResponseDto(
                "Face ID has been updated successfully for your account.",
                true,
                user.getFaceEnrolledAt(),
                user.getFaceLastVerifiedAt(),
                user.getFaceDisabledAt()
        );
    }

    @Transactional(readOnly = true)
    public FaceStatusResponseDto getStatus(String authenticatedEmail) {
        User user = userAccountService.getRequiredByEmail(authenticatedEmail);
        return toStatus(user);
    }

    @Transactional
    public FaceOperationResponseDto disable(String authenticatedEmail) {
        User user = userAccountService.getRequiredByEmail(authenticatedEmail);
        userAccountService.ensureStatusActive(user);
        ensureFaceAuthAllowed(user);

        user.setFaceEnrolled(false);
        user.setFaceDisabledAt(LocalDateTime.now());
        userAccountService.save(user);

        logger.info("Face ID disabled for userId={} email={}", user.getId(), user.getEmail());

        return new FaceOperationResponseDto(
                "Face ID has been disabled for your account. Password sign-in is still available.",
                false,
                user.getFaceEnrolledAt(),
                user.getFaceLastVerifiedAt(),
                user.getFaceDisabledAt()
        );
    }

    @Transactional
    public AuthResponseDto verifyAndSignIn(FaceVerifyRequestDto requestDto) {
        String normalizedEmail = userAccountService.normalizeEmail(requestDto.email());
        faceVerificationAttemptLimiter.checkAllowed(normalizedEmail);

        User user;
        try {
            user = userAccountService.getRequiredByEmail(normalizedEmail);
        } catch (UserNotFoundException exception) {
            faceVerificationAttemptLimiter.recordFailure(normalizedEmail);
            logger.warn("Face ID verification failed because user was not found for email={}", normalizedEmail);
            throw new FaceAuthException(
                    HttpStatus.UNAUTHORIZED,
                    "Face ID sign-in failed",
                    "Face ID sign-in could not be completed for that account. Try again or use your password instead."
            );
        }

        userAccountService.ensureStatusActive(user);
        ensureFaceAuthAllowed(user);

        if (!Boolean.TRUE.equals(user.getFaceEnrolled())) {
            faceVerificationAttemptLimiter.recordFailure(normalizedEmail);
            throw new FaceAuthException(
                    HttpStatus.BAD_REQUEST,
                    "Face ID not enabled",
                    "Face ID is not enabled for this account yet. Use your password or set up Face ID from your security settings."
            );
        }

        String normalizedImage = normalizeImageBase64(requestDto.imageBase64());
        FaceAuthClient.FaceVerificationResult result;
        try {
            result = faceAuthClient.verify(resolveFaceServiceUserId(user), normalizedImage);
        } catch (FaceAuthException exception) {
            if (exception.getStatus() == HttpStatus.NOT_FOUND) {
                faceVerificationAttemptLimiter.recordFailure(normalizedEmail);
                throw new FaceAuthException(
                        HttpStatus.BAD_REQUEST,
                        "Face ID not available",
                        "Face ID is not currently available for this account. Please use your password and set up Face ID again from your security settings."
                );
            }

            throw exception;
        }

        if (!result.match()) {
            faceVerificationAttemptLimiter.recordFailure(normalizedEmail);
            logger.warn(
                    "Face ID verification mismatch for userId={} email={} confidence={} distance={}",
                    user.getId(),
                    user.getEmail(),
                    result.confidence(),
                    result.cosineDistance()
            );
            throw new FaceAuthException(
                    HttpStatus.UNAUTHORIZED,
                    "Face ID verification failed",
                    "We couldn't verify your face from that capture. Please retry or use your password instead.",
                    buildVerificationDetails(result)
            );
        }

        faceVerificationAttemptLimiter.reset(normalizedEmail);
        user.setFaceLastVerifiedAt(LocalDateTime.now());
        userAccountService.markLoginSuccess(user);
        userAccountService.save(user);

        logger.info(
                "Face ID verification succeeded for userId={} email={} confidence={}",
                user.getId(),
                user.getEmail(),
                result.confidence()
        );

        return authTokenService.issue(user);
    }

    private FaceStatusResponseDto toStatus(User user) {
        return new FaceStatusResponseDto(
                Boolean.TRUE.equals(user.getFaceEnrolled()),
                user.getFaceEnrolledAt(),
                user.getFaceLastVerifiedAt(),
                user.getFaceDisabledAt()
        );
    }

    private void ensureFaceAuthAllowed(User user) {
        if (user.getRole() == Role.ADMIN) {
            throw new FaceAuthException(
                    HttpStatus.FORBIDDEN,
                    "Face ID unavailable",
                    "Face ID is not available for administrator accounts."
            );
        }
    }

    private String normalizeImageBase64(String imageBase64) {
        if (imageBase64 == null) {
            throw new IllegalArgumentException("A captured face image is required.");
        }

        String normalized = imageBase64.trim();
        if (normalized.isEmpty()) {
            throw new IllegalArgumentException("A captured face image is required.");
        }

        int base64Separator = normalized.indexOf("base64,");
        if (normalized.startsWith("data:") && base64Separator >= 0) {
            normalized = normalized.substring(base64Separator + "base64,".length());
        }

        normalized = normalized.replaceAll("\\s+", "");
        if (normalized.isBlank()) {
            throw new IllegalArgumentException("A captured face image is required.");
        }

        return normalized;
    }

    private String resolveFaceServiceUserId(User user) {
        return String.valueOf(user.getId());
    }

    private Map<String, Object> buildVerificationDetails(FaceAuthClient.FaceVerificationResult result) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("confidence", result.confidence());
        details.put("cosineDistance", result.cosineDistance());
        details.put("threshold", result.threshold());
        return details;
    }
}
