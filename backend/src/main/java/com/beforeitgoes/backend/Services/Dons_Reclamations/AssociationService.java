package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Association;
import java.util.List;

public interface AssociationService {
    List<Association> getAll();
    List<Association> getActive();
    Association getById(Long id);
    Association create(Association association);
    Association update(Long id, Association association);
    void toggleActive(Long id);
    void delete(Long id);
}