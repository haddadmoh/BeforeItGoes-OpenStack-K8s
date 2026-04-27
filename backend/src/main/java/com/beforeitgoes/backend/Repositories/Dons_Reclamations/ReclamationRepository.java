package com.beforeitgoes.backend.Repositories.Dons_Reclamations;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor; // ✅ NEW

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ReclamationRepository
        extends JpaRepository<Reclamation, Long>,
        JpaSpecificationExecutor<Reclamation> { // ✅ NEW
    // ✅ Existant
    Page<Reclamation> findByClient_Id(Long clientId, Pageable pageable);


    // ✅ Existant
    @Query("""
        SELECT r FROM Reclamation r
        WHERE (:clientId IS NULL OR r.client.id = :clientId)
        AND (:search IS NULL OR
             LOWER(r.sujet) LIKE LOWER(CONCAT('%', :search, '%')) OR
             LOWER(r.description) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:status IS NULL OR r.status = :status)
    """)
    Page<Reclamation> searchReclamations(
            @Param("clientId") Long clientId,
            @Param("search") String search,
            @Param("status") ReclamationStatus status,
            Pageable pageable
    );

    // ✅ Existant — anti-spam
    @Query("""
        SELECT COUNT(r) FROM Reclamation r
        WHERE r.client.id = :clientId
        AND r.createdAt >= :startOfDay
    """)
    Long countTodayByClient(
            @Param("clientId") Long clientId,
            @Param("startOfDay") java.time.LocalDateTime startOfDay
    );

    // ✅ Existant — vendor offers
    @Query("""
        SELECT r FROM Reclamation r
        WHERE r.offer.vendor.id = :vendorId
        ORDER BY r.createdAt DESC
    """)
    Page<Reclamation> findByOffer_Vendor_Id(
            @Param("vendorId") Long vendorId,
            Pageable pageable
    );

    // ✅ Prédiction — temps moyen résolution (native SQL)
    @Query(value = """
        SELECT AVG(TIMESTAMPDIFF(HOUR, r.created_at, h.changed_at))
        FROM reclamations r
        JOIN reclamation_history h ON h.reclamation_id = r.id
        WHERE h.new_status IN ('RESOLUE', 'REJETEE')
        AND (:type IS NULL OR r.type = :type)
        AND (:priority IS NULL OR r.priority = :priority)
    """, nativeQuery = true)
    Double avgResolutionHours(
            @Param("type") String type,
            @Param("priority") String priority
    );

    // ✅ Prédiction — count résolutions
    @Query(value = """
        SELECT COUNT(DISTINCT r.id)
        FROM reclamations r
        JOIN reclamation_history h ON h.reclamation_id = r.id
        WHERE h.new_status IN ('RESOLUE', 'REJETEE')
        AND (:type IS NULL OR r.type = :type)
        AND (:priority IS NULL OR r.priority = :priority)
    """, nativeQuery = true)
    Long countResolved(
            @Param("type") String type,
            @Param("priority") String priority
    );

    // ✅ Prédiction — charge actuelle
    @Query(value = """
        SELECT COUNT(*) FROM reclamations
        WHERE status IN ('OUVERTE', 'EN_COURS')
    """, nativeQuery = true)
    Long countOpenReclamations();
}