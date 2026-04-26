package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review.ReviewStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    // ✅ Uniquement les reviews VISIBLE (filtre modération)
    List<Review> findByOfferIdAndStatusOrderByCreatedAtDesc(Long offerId, ReviewStatus status);

    // Toutes les reviews d'une offre (pour les admins)
    List<Review> findByOfferIdOrderByCreatedAtDesc(Long offerId);

    // Vérifier si un user a déjà reviewé une offre
    boolean existsByUserIdAndOfferId(Long userId, Long offerId);

    // Trouver la review d'un user pour une offre
    Optional<Review> findByUserIdAndOfferId(Long userId, Long offerId);

    // ✅ Moyenne des ratings — uniquement reviews VISIBLE
    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.offer.id = :offerId AND r.status = 'VISIBLE'")
    Double findAverageRatingByOfferId(@Param("offerId") Long offerId);

    // ✅ Nombre total de reviews VISIBLE
    long countByOfferIdAndStatus(Long offerId, ReviewStatus status);

    // Nombre total (toutes)
    long countByOfferId(Long offerId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.offer.vendor.id = :vendorId AND r.status = 'VISIBLE'")
    Double findAverageRatingByVendorId(@Param("vendorId") Long vendorId);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.offer.vendor.id = :vendorId AND r.status = 'VISIBLE'")
    Long countByVendorId(@Param("vendorId") Long vendorId);
}