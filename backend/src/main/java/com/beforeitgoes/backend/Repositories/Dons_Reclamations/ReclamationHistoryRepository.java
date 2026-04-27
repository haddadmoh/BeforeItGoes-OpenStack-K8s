package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ReclamationHistoryRepository extends JpaRepository<ReclamationHistory, Long> {
    List<ReclamationHistory> findByReclamation_IdOrderByChangedAtAsc(Long reclamationId);
}