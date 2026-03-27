package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DonationRepository extends JpaRepository<Donation, Long> {

    // ✅ Pour le VENDOR — ses propres dons
    Page<Donation> findByVendor_Id(Long vendorId, Pageable pageable);

    // ✅ Pour l'ADMIN — tous les dons paginés
    Page<Donation> findAll(Pageable pageable);
}