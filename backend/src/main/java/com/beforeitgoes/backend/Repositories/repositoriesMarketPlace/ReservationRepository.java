package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Reservation;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByUserId(Long userId);

    List<Reservation> findByOfferVendorId(Long vendorId);

    List<Reservation> findByOfferId(Long offerId);

    List<Reservation> findByStatus(ReservationStatus status);

    // ✅ Pour le scheduler : CONFIRMED dont le pickupTime est dépassé
    @Query("SELECT r FROM Reservation r WHERE r.status = :status AND r.pickupTime < :now")
    List<Reservation> findByStatusAndPickupTimeBefore(
            @Param("status") ReservationStatus status,
            @Param("now")    LocalDateTime now);
}