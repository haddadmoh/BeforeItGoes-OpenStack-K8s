package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    // ✅ Toutes les reviews d'une offre
    List<Review> findByOfferIdOrderByCreatedAtDesc(Long offerId);

    // ✅ Vérifier si un user a déjà reviewé une offre
    boolean existsByUserIdAndOfferId(Long userId, Long offerId);

    // ✅ Trouver la review d'un user pour une offre
    Optional<Review> findByUserIdAndOfferId(Long userId, Long offerId);

    // ✅ Moyenne des ratings d'une offre
    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.offer.id = :offerId")
    Double findAverageRatingByOfferId(@Param("offerId") Long offerId);

    // ✅ Nombre total de reviews d'une offre
    long countByOfferId(Long offerId);
}