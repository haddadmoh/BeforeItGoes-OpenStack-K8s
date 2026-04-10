package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review.ReviewStatus;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReviewReaction;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReviewReaction.ReactionType;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReviewRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReviewReactionRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReportRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ReviewService {

    private final ReviewRepository         reviewRepository;
    private final ReviewReactionRepository reactionRepository;
    private final ReportRepository         reportRepository;
    private final UserRepository           userRepository;
    private final OfferRepository          offerRepository;

    // ──────────────────────────────────────────────
    // CREATE REVIEW
    // ──────────────────────────────────────────────

    public ReviewResponseDTO createReview(String userEmail, ReviewRequestDTO dto) {

        User user = getUser(userEmail);

        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException("Only CLIENT users can submit a review.");

        Offer offer = offerRepository.findById(dto.offerId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offer not found with id: " + dto.offerId()));

        if (reviewRepository.existsByUserIdAndOfferId(user.getId(), offer.getId()))
            throw new IllegalArgumentException("You have already reviewed this offer.");

        validateRating(dto.rating());

        Review review = Review.builder()
                .rating(dto.rating())
                .comment(dto.comment())
                .user(user)
                .offer(offer)
                .build();

        Review saved = reviewRepository.save(review);
        log.info("✅ Review created by {} for offer #{}", userEmail, offer.getId());
        return mapToResponseDTO(saved, null, 0, 0);
    }

    // ──────────────────────────────────────────────
    // UPDATE REVIEW
    // ──────────────────────────────────────────────

    public ReviewResponseDTO updateReview(String userEmail, Long reviewId,
                                          ReviewUpdateDTO dto) {

        User   user   = getUser(userEmail);
        Review review = getReview(reviewId);

        if (!review.getUser().getId().equals(user.getId()))
            throw new UnauthorizedRoleException("You are not allowed to update this review.");

        validateRating(dto.rating());

        review.setRating(dto.rating());
        review.setComment(dto.comment());

        Review updated = reviewRepository.save(review);
        log.info("✅ Review #{} updated by {}", reviewId, userEmail);

        ReactionCounts counts     = getReactionCounts(reviewId);
        ReactionType   myReaction = getUserReaction(user.getId(), reviewId);
        return mapToResponseDTO(updated, myReaction, counts.likes(), counts.dislikes());
    }

    // ──────────────────────────────────────────────
    // DELETE REVIEW
    // ──────────────────────────────────────────────

    public void deleteReview(String userEmail, Long reviewId) {

        User   user   = getUser(userEmail);
        Review review = getReview(reviewId);

        boolean isOwner = review.getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isOwner && !isAdmin)
            throw new UnauthorizedRoleException("You are not allowed to delete this review.");

        reportRepository.deleteByReviewId(reviewId);
        reactionRepository.deleteByReviewId(reviewId);
        reviewRepository.delete(review);
        log.info("🗑️ Review #{} deleted by {}", reviewId, userEmail);
    }

    // ──────────────────────────────────────────────
    // ✅ GET REVIEWS BY OFFER — VISIBLE uniquement
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<ReviewResponseDTO> getReviewsByOffer(Long offerId, String userEmail) {

        if (!offerRepository.existsById(offerId))
            throw new ResourceNotFoundException("Offer not found with id: " + offerId);

        Long userId = null;
        if (userEmail != null) {
            userId = userRepository.findByEmailIgnoreCase(userEmail)
                    .map(User::getId).orElse(null);
        }

        final Long finalUserId = userId;

        // ✅ Filtre : uniquement les reviews VISIBLE
        return reviewRepository
                .findByOfferIdAndStatusOrderByCreatedAtDesc(offerId, ReviewStatus.VISIBLE)
                .stream()
                .map(r -> {
                    ReactionCounts counts     = getReactionCounts(r.getId());
                    ReactionType   myReaction = finalUserId != null
                            ? getUserReaction(finalUserId, r.getId())
                            : null;
                    return mapToResponseDTO(r, myReaction, counts.likes(), counts.dislikes());
                })
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // GET RATING SUMMARY — sur reviews VISIBLE
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public RatingSummaryDTO getRatingSummary(Long offerId) {

        if (!offerRepository.existsById(offerId))
            throw new ResourceNotFoundException("Offer not found with id: " + offerId);

        Double avg   = reviewRepository.findAverageRatingByOfferId(offerId);
        long   total = reviewRepository.countByOfferIdAndStatus(offerId, ReviewStatus.VISIBLE);
        double averageRating = avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0;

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
    // GET USER REVIEW FOR OFFER
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ReviewResponseDTO getUserReviewForOffer(String userEmail, Long offerId) {

        User user = getUser(userEmail);

        Review review = reviewRepository.findByUserIdAndOfferId(user.getId(), offerId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Review not found for this user and offer."));

        ReactionCounts counts     = getReactionCounts(review.getId());
        ReactionType   myReaction = getUserReaction(user.getId(), review.getId());
        return mapToResponseDTO(review, myReaction, counts.likes(), counts.dislikes());
    }

    // ──────────────────────────────────────────────
    // REACT TO REVIEW
    // ──────────────────────────────────────────────

    public ReactionCountsDTO reactToReview(String userEmail, Long reviewId,
                                           ReactionRequestDTO dto) {

        User   user   = getUser(userEmail);
        Review review = getReview(reviewId);

        Optional<ReviewReaction> existing =
                reactionRepository.findByUserIdAndReviewId(user.getId(), reviewId);

        if (existing.isPresent()) {
            ReviewReaction reaction = existing.get();
            if (reaction.getType() == dto.type()) {
                reactionRepository.delete(reaction);
                log.info("💬 Reaction removed by {} on review #{}", userEmail, reviewId);
            } else {
                reaction.setType(dto.type());
                reactionRepository.save(reaction);
                log.info("💬 Reaction changed to {} by {} on review #{}", dto.type(), userEmail, reviewId);
            }
        } else {
            ReviewReaction reaction = ReviewReaction.builder()
                    .type(dto.type()).user(user).review(review).build();
            reactionRepository.save(reaction);
            log.info("💬 Reaction {} added by {} on review #{}", dto.type(), userEmail, reviewId);
        }

        ReactionCounts counts = getReactionCounts(reviewId);
        return new ReactionCountsDTO(reviewId, counts.likes(), counts.dislikes());
    }

    // ──────────────────────────────────────────────
    // REMOVE REACTION
    // ──────────────────────────────────────────────

    public ReactionCountsDTO removeReaction(String userEmail, Long reviewId) {

        User user = getUser(userEmail);
        reactionRepository.findByUserIdAndReviewId(user.getId(), reviewId)
                .ifPresent(reactionRepository::delete);

        ReactionCounts counts = getReactionCounts(reviewId);
        return new ReactionCountsDTO(reviewId, counts.likes(), counts.dislikes());
    }

    // ──────────────────────────────────────────────
    // GET REACTIONS
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ReactionCountsDTO getReactions(Long reviewId) {
        getReview(reviewId);
        ReactionCounts counts = getReactionCounts(reviewId);
        return new ReactionCountsDTO(reviewId, counts.likes(), counts.dislikes());
    }

    // ──────────────────────────────────────────────
    // HELPERS PRIVÉS
    // ──────────────────────────────────────────────

    private User getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private Review getReview(Long id) {
        return reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + id));
    }

    private void validateRating(int rating) {
        if (rating < 1 || rating > 5)
            throw new IllegalArgumentException("Rating must be between 1 and 5.");
    }

    private ReactionCounts getReactionCounts(Long reviewId) {
        long likes    = reactionRepository.countByReviewIdAndType(reviewId, ReactionType.LIKE);
        long dislikes = reactionRepository.countByReviewIdAndType(reviewId, ReactionType.DISLIKE);
        return new ReactionCounts(likes, dislikes);
    }

    private ReactionType getUserReaction(Long userId, Long reviewId) {
        return reactionRepository.findByUserIdAndReviewId(userId, reviewId)
                .map(ReviewReaction::getType)
                .orElse(null);
    }

    // ──────────────────────────────────────────────
    // MAPPER
    // ──────────────────────────────────────────────

    private ReviewResponseDTO mapToResponseDTO(Review review,
                                               ReactionType myReaction,
                                               long likes, long dislikes) {
        return new ReviewResponseDTO(
                review.getId(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt(),
                review.getUpdatedAt(),
                review.getUser().getId(),
                review.getUser().getFullName(),
                review.getOffer().getId(),
                likes,
                dislikes,
                myReaction != null ? myReaction.name() : null,
                review.getStatus().name(),    // ✅
                review.getReportCount()        // ✅
        );
    }

    // ──────────────────────────────────────────────
    // DTOs
    // ──────────────────────────────────────────────

    public record ReviewRequestDTO(Long offerId, Integer rating, String comment) {}

    public record ReviewUpdateDTO(Integer rating, String comment) {}

    public record ReactionRequestDTO(ReactionType type) {}

    public record ReviewResponseDTO(
            Long                    id,
            Integer                 rating,
            String                  comment,
            java.time.LocalDateTime createdAt,
            java.time.LocalDateTime updatedAt,
            Long                    userId,
            String                  userName,
            Long                    offerId,
            long                    likes,
            long                    dislikes,
            String                  myReaction,
            String                  status,       // ✅ "VISIBLE" | "HIDDEN"
            int                     reportCount   // ✅
    ) {}

    public record RatingSummaryDTO(Long offerId, Double averageRating, Long totalReviews) {}

    public record ReactionCountsDTO(Long reviewId, long likes, long dislikes) {}

    private record ReactionCounts(long likes, long dislikes) {}
}