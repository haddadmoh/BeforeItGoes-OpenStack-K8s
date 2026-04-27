package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationPriority;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;

public interface ReclamationService {
    Reclamation create(Reclamation reclamation, Long clientId, Long offerId);
    Page<Reclamation> search(Long clientId, String search, String status, Pageable pageable); // ✅
    Page<Reclamation> getByVendorOffers(Long vendorId, Pageable pageable);
     Page<Reclamation> getAllByClientId(Long clientId, Pageable pageable);
    Reclamation getById(Long id);
    Reclamation update(Long id, Reclamation reclamation);
    Reclamation traiter(Long id, String adminResponse, ReclamationStatus status);
    void delete(Long id);
    // ✅ NEW : recherche avancée pour un vendor (réclamations sur ses offres)
    Page<Reclamation> searchByVendor(
            Long vendorId,
            String search,
            ReclamationStatus status,
            ReclamationType type,
            ReclamationPriority priority,
            LocalDateTime fromDate,
            LocalDateTime toDate,
            Pageable pageable
    );
}