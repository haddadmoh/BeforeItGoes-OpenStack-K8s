package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OfferRepository extends JpaRepository<Offer, Long> {

    List<Offer> findByCategory(Category category);

    List<Offer> findByStatus(OfferStatus status);

    List<Offer> findByVendorId(Long vendorId);
}
