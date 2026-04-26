package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Delivery;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DeliveryRepository extends JpaRepository<Delivery, Long> {

    @Query("""
            SELECT d FROM Delivery d
            WHERE d.reservation.id = :reservationId
              AND d.status NOT IN ('DELIVERED', 'FAILED', 'CANCELLED')
            ORDER BY d.createdAt DESC
            """)
    List<Delivery> findActiveByReservationIdOrderByCreatedAtDesc(@Param("reservationId") Long reservationId);

    Optional<Delivery> findFirstByReservationIdOrderByCreatedAtDesc(Long reservationId);

    long countByReservationId(Long reservationId);

    List<Delivery> findByLivreurId(Long livreurId);

    List<Delivery> findByStatus(DeliveryStatus status);

    boolean existsByReservationId(Long reservationId);

    // ── Active deliveries ──────────────────────────────────────────────────────

    /** Active deliveries for a driver (not yet in a terminal state) */
    @Query("""
            SELECT d FROM Delivery d
            WHERE d.livreur.id = :livreurId
              AND d.status NOT IN ('DELIVERED', 'FAILED', 'CANCELLED')
            """)
    List<Delivery> findActivesForLivreur(@Param("livreurId") Long livreurId);

    /** Count of active deliveries per driver — used for workload scoring */
    @Query("""
            SELECT COUNT(d) FROM Delivery d
            WHERE d.livreur.id = :livreurId
              AND d.status NOT IN ('DELIVERED', 'FAILED', 'CANCELLED')
            """)
    long countActivesForLivreur(@Param("livreurId") Long livreurId);

    // ── Rating ─────────────────────────────────────────────────────────────────

    /** All rated deliveries for a driver — used to recalculate average rating */
    @Query("""
            SELECT d FROM Delivery d
            WHERE d.livreur.id = :livreurId
              AND d.clientRating IS NOT NULL
            """)
    List<Delivery> findRatedDeliveriesForDriver(@Param("livreurId") Long livreurId);

    // ── SLA monitoring ─────────────────────────────────────────────────────────

    /**
     * Deliveries still active, not yet flagged as delayed,
     * and whose estimated delivery time has passed.
     */
    @Query("""
            SELECT d FROM Delivery d
            WHERE d.status NOT IN ('DELIVERED', 'FAILED', 'CANCELLED')
              AND d.delayed = false
              AND d.estimatedDeliveryTime IS NOT NULL
              AND d.estimatedDeliveryTime < :now
            """)
    List<Delivery> findOverdueSlaDeliveries(@Param("now") LocalDateTime now);

    // ── Assignment timeout ────────────────────────────────────────────────────

    /**
     * Deliveries stuck in ASSIGNED state since before the given cutoff.
     * Used to detect drivers who never accepted the job.
     */
    @Query("""
            SELECT d FROM Delivery d
            WHERE d.status = 'ASSIGNED'
              AND d.createdAt < :cutoff
              AND d.acceptedAt IS NULL
            """)
    List<Delivery> findTimedOutAssignments(@Param("cutoff") LocalDateTime cutoff);

    // ── Simulation recovery ───────────────────────────────────────────────────

    /** All non-terminal deliveries — used to restart simulations after backend restart */
    @Query("""
            SELECT d FROM Delivery d
            JOIN FETCH d.livreur
            JOIN FETCH d.reservation r
            JOIN FETCH r.offer o
            JOIN FETCH o.vendor
            JOIN FETCH r.user
            WHERE d.status NOT IN ('DELIVERED', 'FAILED', 'CANCELLED')
            """)
    List<Delivery> findAllActiveWithDetails();

    /** Single delivery with all associations eagerly loaded — avoids N+1 in simulation start */
    @Query("""
            SELECT d FROM Delivery d
            JOIN FETCH d.livreur
            JOIN FETCH d.reservation r
            JOIN FETCH r.offer o
            JOIN FETCH o.vendor
            JOIN FETCH r.user
            WHERE d.id = :id
            """)
    Optional<Delivery> findByIdWithDetails(@Param("id") Long id);

    // ── Analytics ──────────────────────────────────────────────────────────────

    List<Delivery> findByLivreurIdAndStatus(Long livreurId, DeliveryStatus status);

    @Query("""
            SELECT COUNT(d) FROM Delivery d
            WHERE d.livreur.id = :livreurId
              AND d.status = 'DELIVERED'
            """)
    long countDeliveredForDriver(@Param("livreurId") Long livreurId);

    @Query("""
            SELECT COUNT(d) FROM Delivery d
            WHERE d.livreur.id = :livreurId
              AND d.status = 'FAILED'
            """)
    long countFailedForDriver(@Param("livreurId") Long livreurId);

    @Query("SELECT COUNT(d) FROM Delivery d WHERE d.status = 'DELIVERED'")
    long countAllDelivered();

    @Query("SELECT COUNT(d) FROM Delivery d WHERE d.status = 'FAILED'")
    long countAllFailed();

    @Query("SELECT COUNT(d) FROM Delivery d WHERE d.delayed = true")
    long countDelayed();
}
