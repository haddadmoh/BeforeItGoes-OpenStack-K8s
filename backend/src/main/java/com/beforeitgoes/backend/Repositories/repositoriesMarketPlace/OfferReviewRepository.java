package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OfferReviewRepository extends JpaRepository<OfferReview, Long> {

    boolean existsByReservationId(Long reservationId);

    Optional<OfferReview> findByReservationId(Long reservationId);

    Page<OfferReview> findByOfferId(Long offerId, Pageable pageable);

    List<OfferReview> findByOfferId(Long offerId);

    @Query("SELECT AVG(r.rating) FROM OfferReview r WHERE r.offer.id = :offerId")
    Double findAverageRatingByOfferId(@Param("offerId") Long offerId);

    @Query("SELECT COUNT(r) FROM OfferReview r WHERE r.offer.id = :offerId")
    Long countByOfferId(@Param("offerId") Long offerId);

    @Query("SELECT AVG(r.rating) FROM OfferReview r WHERE r.offer.vendor.id = :vendorId")
    Double findAverageRatingByVendorId(@Param("vendorId") Long vendorId);

    @Query("SELECT COUNT(r) FROM OfferReview r WHERE r.offer.vendor.id = :vendorId")
    Long countByVendorId(@Param("vendorId") Long vendorId);

    List<OfferReview> findByClientId(Long clientId);
}
