package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ReclamationRepository extends JpaRepository<Reclamation, Long> {

    // ✅ corrigé : client_Id au lieu de clientId
    Page<Reclamation> findByClient_Id(Long clientId, Pageable pageable);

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
            @Param("status") ReclamationStatus status, // ✅ enum au lieu de String
            Pageable pageable
    );
    @Query("""
    SELECT COUNT(r) FROM Reclamation r
    WHERE r.client.id = :clientId
    AND r.createdAt >= :startOfDay
""")
    Long countTodayByClient(
            @Param("clientId") Long clientId,
            @Param("startOfDay") java.time.LocalDateTime startOfDay
    );
    @Query("""
    SELECT r FROM Reclamation r
    WHERE r.offer.vendor.id = :vendorId
    ORDER BY r.createdAt DESC
""")
    Page<Reclamation> findByOffer_Vendor_Id(
            @Param("vendorId") Long vendorId,
            Pageable pageable
    );
}