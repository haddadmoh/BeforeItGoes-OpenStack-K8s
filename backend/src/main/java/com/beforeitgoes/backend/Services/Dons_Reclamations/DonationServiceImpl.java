package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Association;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationUnit;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.AssociationRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class DonationServiceImpl implements DonationService {

    private final DonationRepository repo;
    private final UserRepository userRepository;
    private final OfferRepository offerRepository;
    private final AssociationRepository associationRepository;
    private final EmailService emailService;


    @Override
    public Donation create(Donation donation, Long vendorId, Long offerId, Long associationId) {
        User vendor = userRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("User not found: " + vendorId));

        if (vendor.getRole() != Role.VENDOR) {
            throw new RuntimeException("User is not a VENDOR");
        }

        Offer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new RuntimeException("Offer not found: " + offerId));

        // ✅ Association dynamique
        if (associationId != null) {
            Association association = associationRepository.findById(associationId)
                    .orElseThrow(() -> new RuntimeException("Association not found: " + associationId));
            donation.setAssociation(association);
        }

        // ✅ Default unit si non fournie
        if (donation.getUnit() == null) {
            donation.setUnit(DonationUnit.KG);
        }

        donation.setVendor(vendor);
        donation.setOffer(offer);
        return repo.save(donation);
    }

    @Override
    public Page<Donation> getAll(String status, Pageable pageable) {
        if (status != null && !status.isBlank()) {
            DonationStatus donationStatus = DonationStatus.valueOf(status);
            return repo.findByStatus(donationStatus, pageable);
        }
        return repo.findAll(pageable);
    }

    @Override
    public Page<Donation> getByVendor(Long vendorId, Pageable pageable) {
        return repo.findByVendor_Id(vendorId, pageable);
    }

    @Override
    public Donation getById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Donation not found: " + id));
    }

    @Override
    public Donation update(Long id, Donation donation) {
        Donation existing = getById(id);

        // ✅ Champs simples
        existing.setQuantity(donation.getQuantity());

        if (donation.getUnit() != null) {
            existing.setUnit(donation.getUnit());
        }
        if (donation.getPickupDate() != null) {
            existing.setPickupDate(donation.getPickupDate());
        }
        if (donation.getNotes() != null) {
            existing.setNotes(donation.getNotes());
        }

        // ✅ Met à jour l'association si fournie
        if (donation.getAssociation() != null && donation.getAssociation().getId() != null) {
            Association association = associationRepository
                    .findById(donation.getAssociation().getId())
                    .orElseThrow(() -> new RuntimeException("Association not found"));
            existing.setAssociation(association);
        }

        return repo.save(existing);
    }

    @Override
    public Donation changerStatus(Long id, DonationStatus status) {
        return changerStatus(id, status, null);
    }

    /**
     * ✅ Surcharge : permet de passer une raison (obligatoire si ANNULEE).
     * L'ancienne signature est conservée pour rétro-compatibilité.
     */
    @Override
    public Donation changerStatus(Long id, DonationStatus status, String reason) {
        Donation existing = getById(id);

        if (existing.getStatus() == DonationStatus.LIVREE ||
                existing.getStatus() == DonationStatus.ANNULEE) {
            throw new RuntimeException("Donation already finalized");
        }

        // ✅ Validation : raison obligatoire pour annulation
        if (status == DonationStatus.ANNULEE) {
            if (reason == null || reason.isBlank()) {
                throw new RuntimeException("Cancellation reason is required");
            }
            existing.setCancellationReason(reason);
        }

        existing.setStatus(status);
        // Note: deliveredAt est set automatiquement par @PreUpdate dans l'entité
        Donation saved = repo.save(existing);

        // ✅ Email automatique quand LIVREE
        if (status == DonationStatus.LIVREE) {
            emailService.sendDonationConfirmation(saved);
        }

        return saved;
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }

    // ✅ NEW : recherche avancée avec filtres dynamiques
    @Override
    public Page<Donation> searchByVendor(
            Long vendorId,
            String search,
            DonationStatus status,
            Long associationId,
            LocalDateTime fromDate,
            LocalDateTime toDate,
            Pageable pageable
    ) {
        var spec = DonationSpecifications.withFilters(
                vendorId, search, status, associationId, fromDate, toDate
        );
        return repo.findAll(spec, pageable);
    }
}