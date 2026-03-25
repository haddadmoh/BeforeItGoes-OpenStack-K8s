package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OfferItemRepository extends JpaRepository<OfferItem, Long> {

    // Récupérer tous les items d'une offre
    List<OfferItem> findByOfferId(Long offerId);

    // Supprimer tous les items d'une offre (utile lors de la suppression d'une offre)
    void deleteByOfferId(Long offerId);
}