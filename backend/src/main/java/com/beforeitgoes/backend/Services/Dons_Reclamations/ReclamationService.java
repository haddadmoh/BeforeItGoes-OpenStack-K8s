package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
}