package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import java.util.List;

public interface ReclamationService {
    Reclamation create(Reclamation reclamation, Long clientId, Long offerId);
    List<Reclamation> getAll();
    Reclamation getById(Long id);
    Reclamation update(Long id, Reclamation reclamation);
    Reclamation traiter(Long id, String adminResponse, ReclamationStatus status);
    void delete(Long id);
}