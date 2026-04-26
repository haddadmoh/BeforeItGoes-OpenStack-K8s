package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Report;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Report.ReportReason;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review.ReviewStatus;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReportRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReviewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ReportService {

    // ✅ Seuil de signalements avant masquage automatique
    private static final int REPORT_THRESHOLD = 5;

    private final ReportRepository  reportRepository;
    private final ReviewRepository  reviewRepository;
    private final UserRepository    userRepository;

    // ──────────────────────────────────────────────
    // REPORT A REVIEW
    // ──────────────────────────────────────────────

    public ReportResponseDTO reportReview(String userEmail, Long reviewId,
                                          ReportRequestDTO dto) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found: " + userEmail));

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Review not found with id: " + reviewId));

        // ✅ Empêcher l'auto-signalement
        if (review.getUser().getId().equals(user.getId()))
            throw new IllegalArgumentException(
                    "You cannot report your own review.");

        // ✅ Vérifier doublon (une seule fois par user/review)
        if (reportRepository.existsByUserIdAndReviewId(user.getId(), reviewId))
            throw new IllegalArgumentException(
                    "You have already reported this review.");

        // ✅ Vérifier que la review est encore visible
        if (review.getStatus() == ReviewStatus.HIDDEN)
            throw new IllegalArgumentException(
                    "This review has already been hidden.");

        // ✅ Créer le signalement
        Report report = Report.builder()
                .reason(dto.reason())
                .user(user)
                .review(review)
                .build();

        reportRepository.save(report);
        log.info("🚩 Review #{} reported by {} for reason: {}", reviewId, userEmail, dto.reason());

        // ✅ Incrémenter le compteur
        review.setReportCount(review.getReportCount() + 1);

        // ✅ Auto-masquage si seuil atteint
        boolean hidden = false;
        if (review.getReportCount() >= REPORT_THRESHOLD) {
            review.setStatus(ReviewStatus.HIDDEN);
            hidden = true;
            log.warn("🔒 Review #{} automatically HIDDEN after {} reports.",
                    reviewId, review.getReportCount());
        }

        reviewRepository.save(review);

        return new ReportResponseDTO(
                reviewId,
                review.getReportCount(),
                hidden,
                hidden
                        ? "Review has been hidden after reaching the report threshold."
                        : "Report submitted successfully. Thank you for helping keep the community safe."
        );
    }

    // ──────────────────────────────────────────────
    // CHECK IF USER ALREADY REPORTED
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public boolean hasUserReported(String userEmail, Long reviewId) {
        return userRepository.findByEmailIgnoreCase(userEmail)
                .map(user -> reportRepository.existsByUserIdAndReviewId(user.getId(), reviewId))
                .orElse(false);
    }

    // ──────────────────────────────────────────────
    // DTOs
    // ──────────────────────────────────────────────

    public record ReportRequestDTO(ReportReason reason) {}

    public record ReportResponseDTO(
            Long    reviewId,
            int     reportCount,
            boolean hidden,
            String  message
    ) {}
}