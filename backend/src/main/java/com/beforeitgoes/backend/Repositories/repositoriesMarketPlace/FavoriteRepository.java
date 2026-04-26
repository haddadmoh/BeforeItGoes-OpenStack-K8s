package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Favorite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    // ✅ Tous les favoris d'un user
    List<Favorite> findByUserId(Long userId);

    // ✅ Vérifier si un favori existe déjà
    boolean existsByUserIdAndOfferId(Long userId, Long offerId);

    // ✅ Supprimer un favori spécifique
    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.user.id = :userId AND f.offer.id = :offerId")
    void deleteByUserIdAndOfferId(
            @Param("userId")  Long userId,
            @Param("offerId") Long offerId
    );

    // ✅ Nombre de favoris pour une offre
    long countByOfferId(Long offerId);

    // ✅ Liste des offerId favoris d'un user (pour isFavorite)
    @Query("SELECT f.offer.id FROM Favorite f WHERE f.user.id = :userId")
    List<Long> findOfferIdsByUserId(@Param("userId") Long userId);
}