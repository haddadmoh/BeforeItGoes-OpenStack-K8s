package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DonationRepository extends JpaRepository<Donation, Long> {

    Page<Donation> findByVendor_Id(Long vendorId, Pageable pageable);
    Page<Donation> findAll(Pageable pageable);
    Page<Donation> findByStatus(DonationStatus status, Pageable pageable);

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
}