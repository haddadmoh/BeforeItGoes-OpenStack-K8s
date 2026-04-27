package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.persistence.Column;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface DonationRepository
        extends JpaRepository<Donation, Long>,
        JpaSpecificationExecutor<Donation> { // ✅ NEW

    Page<Donation> findByStatus(DonationStatus status, Pageable pageable);

    Page<Donation> findByVendor_Id(Long vendorId, Pageable pageable);

    // ✅ Stats — count par status
    @Query("SELECT d.status, COUNT(d) FROM Donation d GROUP BY d.status")
    List<Object[]> countByStatus();

    // ✅ Stats — top vendors
    @Query("""
        SELECT d.vendor.fullName, d.vendor.email, COUNT(d)
        FROM Donation d
        GROUP BY d.vendor.id, d.vendor.fullName, d.vendor.email
        ORDER BY COUNT(d) DESC
    """)
    List<Object[]> topVendors();

    // ✅ Stats — évolution mensuelle
    @Query("""
        SELECT YEAR(d.createdAt), MONTH(d.createdAt), COUNT(d)
        FROM Donation d
        GROUP BY YEAR(d.createdAt), MONTH(d.createdAt)
        ORDER BY YEAR(d.createdAt), MONTH(d.createdAt)
    """)
    List<Object[]> monthlyEvolution();

    // ✅ Stats — total général
    @Query("SELECT COUNT(d) FROM Donation d")
    Long countTotal();

    // ✅ PDF vendor — tous ses dons sans pagination
    List<Donation> findByVendor_IdOrderByCreatedAtDesc(Long vendorId);

    // ✅ Top associations par nombre de donations
    @Query("SELECT a.name, a.domain, COUNT(d) FROM Donation d " +
            "JOIN d.association a " +
            "WHERE a IS NOT NULL " +
            "GROUP BY a.id, a.name, a.domain " +
            "ORDER BY COUNT(d) DESC")
    List<Object[]> topAssociations();

    // ✅ Donations EN_ATTENTE créées avant X, rappel pas encore envoyé
    List<Donation> findByStatusAndCreatedAtBeforeAndReminderSentAtIsNull(
            DonationStatus status,
            LocalDateTime before
    );

    // ✅ Donations EN_ATTENTE créées avant X, alerte admin pas encore envoyée
    List<Donation> findByStatusAndCreatedAtBeforeAndAlertSentAtIsNull(
            DonationStatus status,
            LocalDateTime before
    );
}