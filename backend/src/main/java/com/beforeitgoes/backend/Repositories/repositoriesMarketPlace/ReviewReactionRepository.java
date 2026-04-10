package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReviewReaction;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReviewReaction.ReactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ReviewReactionRepository extends JpaRepository<ReviewReaction, Long> {

    // ✅ Trouver la réaction d'un user pour une review
    Optional<ReviewReaction> findByUserIdAndReviewId(Long userId, Long reviewId);

    // ✅ Compter les LIKE d'une review
    long countByReviewIdAndType(Long reviewId, ReactionType type);

    // ✅ Supprimer toutes les réactions d'une review (quand on supprime la review)
    void deleteByReviewId(Long reviewId);

    // ✅ Vérifier si un user a réagi à une review
    boolean existsByUserIdAndReviewId(Long userId, Long reviewId);

    // ✅ Compter les réactions groupées
    @Query("SELECT r.type, COUNT(r) FROM ReviewReaction r WHERE r.review.id = :reviewId GROUP BY r.type")
    java.util.List<Object[]> countByReviewIdGroupedByType(@Param("reviewId") Long reviewId);
}