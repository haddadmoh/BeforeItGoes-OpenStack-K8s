package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Association;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AssociationRepository extends JpaRepository<Association, Long> {
    List<Association> findByIsActiveTrue();
    boolean existsByNameIgnoreCase(String name);
}