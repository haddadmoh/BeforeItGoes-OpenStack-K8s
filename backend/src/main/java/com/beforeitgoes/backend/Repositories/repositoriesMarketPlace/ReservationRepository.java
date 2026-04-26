package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Reservation;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReservationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    // ── Existants (non paginés — utilisés par le scheduler et autres) ─
    List<Reservation> findByUserId(Long userId);
    List<Reservation> findByOfferVendorId(Long vendorId);
    List<Reservation> findByOfferId(Long offerId);
    List<Reservation> findByStatus(ReservationStatus status);

    @Query("SELECT r FROM Reservation r WHERE r.status = :status AND r.pickupTime < :now")
    List<Reservation> findByStatusAndPickupTimeBefore(
            @Param("status") ReservationStatus status,
            @Param("now")    LocalDateTime now);

    // ── ✅ CLIENT — paginé ────────────────────────────────

    // Toutes les réservations du client
    Page<Reservation> findByUserId(Long userId, Pageable pageable);

    // Client + filter statut
    Page<Reservation> findByUserIdAndStatus(Long userId, ReservationStatus status, Pageable pageable);

    // Client + search (offerTitle ou userName)
    @Query("SELECT r FROM Reservation r WHERE r.user.id = :userId AND (" +
            "LOWER(r.offer.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Reservation> findByUserIdAndSearch(
            @Param("userId") Long userId,
            @Param("search") String search,
            Pageable pageable);

    // Client + search + statut
    @Query("SELECT r FROM Reservation r WHERE r.user.id = :userId " +
            "AND r.status = :status AND (" +
            "LOWER(r.offer.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Reservation> findByUserIdAndStatusAndSearch(
            @Param("userId") Long userId,
            @Param("status") ReservationStatus status,
            @Param("search") String search,
            Pageable pageable);

    // ── ✅ VENDOR — paginé ────────────────────────────────

    // Toutes les réservations sur les offres du vendor
    Page<Reservation> findByOfferVendorId(Long vendorId, Pageable pageable);

    // Vendor + filter statut
    Page<Reservation> findByOfferVendorIdAndStatus(Long vendorId, ReservationStatus status, Pageable pageable);

    // Vendor + search (offerTitle ou client fullName)
    @Query("SELECT r FROM Reservation r WHERE r.offer.vendor.id = :vendorId AND (" +
            "LOWER(r.offer.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Reservation> findByOfferVendorIdAndSearch(
            @Param("vendorId") Long vendorId,
            @Param("search")   String search,
            Pageable pageable);

    // Vendor + search + statut
    @Query("SELECT r FROM Reservation r WHERE r.offer.vendor.id = :vendorId " +
            "AND r.status = :status AND (" +
            "LOWER(r.offer.title) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Reservation> findByOfferVendorIdAndStatusAndSearch(
            @Param("vendorId") Long vendorId,
            @Param("status")   ReservationStatus status,
            @Param("search")   String search,
            Pageable pageable);

}