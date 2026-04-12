package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;

public interface DonationService {

    Donation create(Donation donation, Long vendorId, Long offerId, Long associationId);

    Page<Donation> getAll(String status, Pageable pageable);

    Page<Donation> getByVendor(Long vendorId, Pageable pageable);

    Donation getById(Long id);

    Donation update(Long id, Donation donation);

    Donation changerStatus(Long id, DonationStatus status);

    //
    Donation changerStatus(Long id, DonationStatus status, String reason);

    void delete(Long id);
    // ✅ NEW : recherche avancée avec filtres

    Page<Donation> searchByVendor(
            Long vendorId,
            String search,
            DonationStatus status,
            Long associationId,
            LocalDateTime fromDate,
            LocalDateTime toDate,
            Pageable pageable
    );
}