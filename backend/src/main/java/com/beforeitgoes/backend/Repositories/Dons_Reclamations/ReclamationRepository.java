package com.beforeitgoes.backend.Repositories.Dons_Reclamations;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

// ReclamationRepository.java
@Repository
public interface ReclamationRepository extends JpaRepository<Reclamation, Long> {
}