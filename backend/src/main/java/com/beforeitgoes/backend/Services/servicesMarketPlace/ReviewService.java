package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReviewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final UserRepository   userRepository;
    private final OfferRepository  offerRepository;

    // ──────────────────────────────────────────────
    // CREATE REVIEW
    // ──────────────────────────────────────────────

    public ReviewResponseDTO createReview(String userEmail, ReviewRequestDTO dto) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found: " + userEmail));

        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException(
                    "Only users with role CLIENT can submit a review.");

        Offer offer = offerRepository.findById(dto.offerId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offer not found with id: " + dto.offerId()));

        if (reviewRepository.existsByUserIdAndOfferId(user.getId(), offer.getId()))
            throw new IllegalArgumentException(
                    "You have already reviewed this offer.");

        if (dto.rating() < 1 || dto.rating() > 5)
            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5.");

        Review review = Review.builder()
                .rating(dto.rating())
                .comment(dto.comment())
                .user(user)
                .offer(offer)
                .build();

        Review saved = reviewRepository.save(review);
        log.info("✅ Review created by {} for offer #{}", userEmail, offer.getId());

        return mapToResponseDTO(saved);
    }

    // ──────────────────────────────────────────────
    // ✅ UPDATE REVIEW
    // ──────────────────────────────────────────────

    public ReviewResponseDTO updateReview(String userEmail, Long reviewId,
                                          ReviewUpdateDTO dto) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found: " + userEmail));

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Review not found with id: " + reviewId));

        // ✅ Vérifier que l'user est le propriétaire de la review
        if (!review.getUser().getId().equals(user.getId()))
            throw new UnauthorizedRoleException(
                    "You are not allowed to update this review.");

        // ✅ Valider le rating
        if (dto.rating() < 1 || dto.rating() > 5)
            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5.");

        review.setRating(dto.rating());
        review.setComment(dto.comment());
        // updatedAt est géré automatiquement par @PreUpdate

        Review updated = reviewRepository.save(review);
        log.info("✅ Review #{} updated by {}", reviewId, userEmail);

        return mapToResponseDTO(updated);
    }

    // ──────────────────────────────────────────────
    // GET REVIEWS BY OFFER
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<ReviewResponseDTO> getReviewsByOffer(Long offerId) {

        if (!offerRepository.existsById(offerId))
            throw new ResourceNotFoundException("Offer not found with id: " + offerId);

        return reviewRepository.findByOfferIdOrderByCreatedAtDesc(offerId)
                .stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // GET RATING SUMMARY
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public RatingSummaryDTO getRatingSummary(Long offerId) {

        if (!offerRepository.existsById(offerId))
            throw new ResourceNotFoundException("Offer not found with id: " + offerId);

        Double avg   = reviewRepository.findAverageRatingByOfferId(offerId);
        long   total = reviewRepository.countByOfferId(offerId);

        double averageRating = avg != null
                ? Math.round(avg * 10.0) / 10.0
                : 0.0;

        return new RatingSummaryDTO(offerId, averageRating, total);
    }

    // ──────────────────────────────────────────────
    // CHECK IF USER ALREADY REVIEWED
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public boolean hasUserReviewed(String userEmail, Long offerId) {
        return userRepository.findByEmailIgnoreCase(userEmail)
                .map(user -> reviewRepository.existsByUserIdAndOfferId(user.getId(), offerId))
                .orElse(false);
    }

    // ──────────────────────────────────────────────
    // ✅ GET USER REVIEW FOR AN OFFER
    //    Retourne la review de l'user pour une offre
    //    (utile pour pré-remplir le formulaire d'édition)
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ReviewResponseDTO getUserReviewForOffer(String userEmail, Long offerId) {

        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found: " + userEmail));

        return reviewRepository.findByUserIdAndOfferId(user.getId(), offerId)
                .map(this::mapToResponseDTO)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Review not found for this user and offer."));
    }

    // ──────────────────────────────────────────────
    // MAPPER
    // ──────────────────────────────────────────────

    private ReviewResponseDTO mapToResponseDTO(Review review) {
        return new ReviewResponseDTO(
                review.getId(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt(),
                review.getUpdatedAt(),
                review.getUser().getId(),
                review.getUser().getFullName(),
                review.getOffer().getId()
        );
    }

    // ──────────────────────────────────────────────
    // DTOs
    // ──────────────────────────────────────────────

    public record ReviewRequestDTO(
            Long    offerId,
            Integer rating,
            String  comment
    ) {}

    // ✅ DTO pour l'update (sans offerId)
    public record ReviewUpdateDTO(
            Integer rating,
            String  comment
    ) {}

    public record ReviewResponseDTO(
            Long                    id,
            Integer                 rating,
            String                  comment,
            java.time.LocalDateTime createdAt,
            java.time.LocalDateTime updatedAt,  // ✅ ajout
            Long                    userId,
            String                  userName,
            Long                    offerId
    ) {}

    public record RatingSummaryDTO(
            Long   offerId,
            Double averageRating,
            Long   totalReviews
    ) {}
}