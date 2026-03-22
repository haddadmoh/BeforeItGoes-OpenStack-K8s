package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;

import java.util.List;

// ReclamationService.java
public interface ReclamationService {
    Reclamation create(Reclamation reclamation, Long clientId);
    List<Reclamation> getAll();
    Reclamation getById(Long id);
    Reclamation update(Long id, Reclamation reclamation);
    void delete(Long id);
}