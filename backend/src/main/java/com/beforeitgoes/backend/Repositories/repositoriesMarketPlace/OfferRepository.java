package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OfferRepository extends JpaRepository<Offer, Long> {

    // ── Existants ────────────────────────────────────────
    List<Offer> findByCategory(Category category);
    List<Offer> findByStatus(OfferStatus status);
    List<Offer> findByVendorId(Long vendorId);
    List<Offer> findByStatusAndPickupEndTimeBefore(OfferStatus status, LocalDateTime dateTime);

    // ── ✅ Pagination sans filtre ─────────────────────────
    Page<Offer> findAll(Pageable pageable);

    // ── ✅ Search par titre (case-insensitive) + pagination ──
    Page<Offer> findByTitleContainingIgnoreCase(String title, Pageable pageable);

    // ── ✅ Filter par status + pagination ────────────────
    Page<Offer> findByStatus(OfferStatus status, Pageable pageable);

    // ── ✅ Search + Filter combinés + pagination ──────────
    @Query("SELECT o FROM Offer o WHERE " +
            "LOWER(o.title) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "AND o.status = :status")
    Page<Offer> findByTitleContainingIgnoreCaseAndStatus(
            @Param("search") String search,
            @Param("status") OfferStatus status,
            Pageable pageable);

    // ── ✅ Vendor — ses propres offres paginées ──────────
    Page<Offer> findByVendorId(Long vendorId, Pageable pageable);

    // ── ✅ Vendor — search + filter paginé ───────────────
    @Query("SELECT o FROM Offer o WHERE o.vendor.id = :vendorId " +
            "AND LOWER(o.title) LIKE LOWER(CONCAT('%', :search, '%'))")
    Page<Offer> findByVendorIdAndTitleContainingIgnoreCase(
            @Param("vendorId") Long vendorId,
            @Param("search")   String search,
            Pageable pageable);

    @Query("SELECT o FROM Offer o WHERE o.vendor.id = :vendorId " +
            "AND o.status = :status")
    Page<Offer> findByVendorIdAndStatus(
            @Param("vendorId") Long vendorId,
            @Param("status")   OfferStatus status,
            Pageable pageable);

    @Query("SELECT o FROM Offer o WHERE o.vendor.id = :vendorId " +
            "AND LOWER(o.title) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "AND o.status = :status")
    Page<Offer> findByVendorIdAndTitleContainingIgnoreCaseAndStatus(
            @Param("vendorId") Long vendorId,
            @Param("search")   String search,
            @Param("status")   OfferStatus status,
            Pageable pageable);

    // ── ✅ Scheduler — offres ACTIVE dont pickupEndTime est dépassé ───────
    @Query("SELECT o FROM Offer o WHERE o.status = :status AND o.pickupEndTime < :now")
    List<Offer> findExpiredOffers(
            @Param("status") OfferStatus status,
            @Param("now")    LocalDateTime now
    );
}