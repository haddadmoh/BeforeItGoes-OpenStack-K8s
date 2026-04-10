package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.ReviewService;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    // ── POST /api/reviews — créer ─────────────────────────
    @PostMapping("/reviews")
    public ResponseEntity<ReviewService.ReviewResponseDTO> createReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestBody ReviewService.ReviewRequestDTO dto) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(reviewService.createReview(currentUser.getUsername(), dto));
    }

    // ── PUT /api/reviews/{reviewId} — modifier ────────────
    @PutMapping("/reviews/{reviewId}")
    public ResponseEntity<ReviewService.ReviewResponseDTO> updateReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId,
            @RequestBody ReviewService.ReviewUpdateDTO dto) {

        return ResponseEntity.ok(
                reviewService.updateReview(currentUser.getUsername(), reviewId, dto));
    }

    // ── ✅ DELETE /api/reviews/{reviewId} — supprimer ─────
    @DeleteMapping("/reviews/{reviewId}")
    public ResponseEntity<Void> deleteReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId) {

        reviewService.deleteReview(currentUser.getUsername(), reviewId);
        return ResponseEntity.noContent().build(); // 204
    }

    // ── GET /api/offers/{offerId}/reviews ─────────────────
    @GetMapping("/offers/{offerId}/reviews")
    public ResponseEntity<List<ReviewService.ReviewResponseDTO>> getReviewsByOffer(
            @PathVariable Long offerId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        String email = currentUser != null ? currentUser.getUsername() : null;
        return ResponseEntity.ok(reviewService.getReviewsByOffer(offerId, email));
    }

    // ── GET /api/offers/{offerId}/rating ──────────────────
    @GetMapping("/offers/{offerId}/rating")
    public ResponseEntity<ReviewService.RatingSummaryDTO> getRatingSummary(
            @PathVariable Long offerId) {

        return ResponseEntity.ok(reviewService.getRatingSummary(offerId));
    }

    // ── GET /api/offers/{offerId}/reviews/me ─────────────
    @GetMapping("/offers/{offerId}/reviews/me")
    public ResponseEntity<Boolean> hasUserReviewed(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long offerId) {

        return ResponseEntity.ok(
                reviewService.hasUserReviewed(currentUser.getUsername(), offerId));
    }

    // ── GET /api/offers/{offerId}/reviews/my-review ──────
    @GetMapping("/offers/{offerId}/reviews/my-review")
    public ResponseEntity<ReviewService.ReviewResponseDTO> getUserReviewForOffer(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long offerId) {

        return ResponseEntity.ok(
                reviewService.getUserReviewForOffer(currentUser.getUsername(), offerId));
    }

    // ── ✅ POST /api/reviews/{reviewId}/react — like/dislike
    @PostMapping("/reviews/{reviewId}/react")
    public ResponseEntity<ReviewService.ReactionCountsDTO> reactToReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId,
            @RequestBody ReviewService.ReactionRequestDTO dto) {

        return ResponseEntity.ok(
                reviewService.reactToReview(currentUser.getUsername(), reviewId, dto));
    }

    // ── ✅ DELETE /api/reviews/{reviewId}/react — supprimer réaction
    @DeleteMapping("/reviews/{reviewId}/react")
    public ResponseEntity<ReviewService.ReactionCountsDTO> removeReaction(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId) {

        return ResponseEntity.ok(
                reviewService.removeReaction(currentUser.getUsername(), reviewId));
    }

    // ── ✅ GET /api/reviews/{reviewId}/reactions ──────────
    @GetMapping("/reviews/{reviewId}/reactions")
    public ResponseEntity<ReviewService.ReactionCountsDTO> getReactions(
            @PathVariable Long reviewId) {

        return ResponseEntity.ok(reviewService.getReactions(reviewId));
    }
}