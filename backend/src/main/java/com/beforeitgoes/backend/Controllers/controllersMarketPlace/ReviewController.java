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

    // ── POST /api/reviews — créer une review ─────────────
    @PostMapping("/reviews")
    public ResponseEntity<ReviewService.ReviewResponseDTO> createReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestBody ReviewService.ReviewRequestDTO dto) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(reviewService.createReview(currentUser.getUsername(), dto));
    }

    // ── PUT /api/reviews/{reviewId} — modifier une review ─
    @PutMapping("/reviews/{reviewId}")
    public ResponseEntity<ReviewService.ReviewResponseDTO> updateReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId,
            @RequestBody ReviewService.ReviewUpdateDTO dto) {

        return ResponseEntity.ok(
                reviewService.updateReview(currentUser.getUsername(), reviewId, dto));
    }

    // ── GET /api/offers/{offerId}/reviews ─────────────────
    @GetMapping("/offers/{offerId}/reviews")
    public ResponseEntity<List<ReviewService.ReviewResponseDTO>> getReviewsByOffer(
            @PathVariable Long offerId) {

        return ResponseEntity.ok(reviewService.getReviewsByOffer(offerId));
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
    // ✅ Retourne la review de l'user pour pré-remplir le form d'édition
    @GetMapping("/offers/{offerId}/reviews/my-review")
    public ResponseEntity<ReviewService.ReviewResponseDTO> getUserReviewForOffer(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long offerId) {

        return ResponseEntity.ok(
                reviewService.getUserReviewForOffer(currentUser.getUsername(), offerId));
    }
}