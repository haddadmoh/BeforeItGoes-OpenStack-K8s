package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OfferRepository extends JpaRepository<Offer, Long> {

    // ── Stock-safe lookup (row-level lock prevents overselling) ──────────────
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Offer o WHERE o.id = :id")
    Optional<Offer> findByIdForUpdate(@Param("id") Long id);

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

    // ── Scheduler & n8n (from A) ──────────────────────────────────────────────

    @Query("SELECT o FROM Offer o WHERE o.status = :status AND o.pickupEndTime < :now")
    List<Offer> findExpiredOffers(
            @Param("status") OfferStatus status,
            @Param("now")    LocalDateTime now);

    @Query("SELECT o FROM Offer o WHERE o.status = :status")
    List<Offer> findByStatusList(@Param("status") OfferStatus status);

    @Query("SELECT o FROM Offer o WHERE o.status = 'ARCHIVED' AND o.archivedAt < :cutoff")
    List<Offer> findOldArchivedOffers(@Param("cutoff") LocalDateTime cutoff);

    @Query("SELECT COUNT(o) FROM Offer o WHERE o.status = 'ARCHIVED' AND o.archivedAt < :cutoff")
    long countOldArchivedOffers(@Param("cutoff") LocalDateTime cutoff);

    @Query("SELECT COUNT(o) FROM Offer o WHERE o.status = :status")
    long countByStatus(@Param("status") OfferStatus status);

    // ── Dashboard Admin analytics (from A) ────────────────────────────────────

    @Query("SELECT o.status, COUNT(o) FROM Offer o GROUP BY o.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT AVG((o.originalPrice - o.discountedPrice) / o.originalPrice * 100) FROM Offer o " +
            "WHERE o.originalPrice > 0")
    Double findAvgDiscountPercent();

    @Query(value =
            "SELECT DATE(created_at) AS day, COUNT(*) AS cnt " +
                    "FROM offers " +
                    "WHERE created_at >= :from " +
                    "GROUP BY DATE(created_at) " +
                    "ORDER BY day ASC",
            nativeQuery = true)
    List<Object[]> countOffersCreatedPerDay(@Param("from") LocalDateTime from);

    @Query("SELECT o.category, COUNT(o) FROM Offer o GROUP BY o.category ORDER BY COUNT(o) DESC")
    List<Object[]> countGroupedByCategory();

    @Query(value =
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, status, COUNT(*) AS cnt " +
                    "FROM offers " +
                    "WHERE created_at >= :from " +
                    "GROUP BY DATE_FORMAT(created_at, '%Y-%m'), status " +
                    "ORDER BY month ASC",
            nativeQuery = true)
    List<Object[]> countGroupedByMonthAndStatus(@Param("from") LocalDateTime from);

    @Query("SELECT o.category, " +
            "AVG(o.originalPrice), " +
            "AVG(o.discountedPrice), " +
            "AVG((o.originalPrice - o.discountedPrice) / o.originalPrice * 100) " +
            "FROM Offer o WHERE o.originalPrice > 0 GROUP BY o.category")
    List<Object[]> findAvgPriceByCategory();

    @Query("SELECT " +
            "COUNT(CASE WHEN o.status = 'SOLD_OUT' THEN 1 END), " +
            "COUNT(CASE WHEN o.status = 'EXPIRED'  THEN 1 END) " +
            "FROM Offer o WHERE o.status IN ('SOLD_OUT', 'EXPIRED')")
    List<Object[]> findSoldOutVsExpiredCount();
}