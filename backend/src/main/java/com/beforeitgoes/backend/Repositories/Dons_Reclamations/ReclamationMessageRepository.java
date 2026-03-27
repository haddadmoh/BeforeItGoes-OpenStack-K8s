package com.beforeitgoes.backend.Repositories.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ReclamationMessageRepository extends JpaRepository<ReclamationMessage, Long> {
    List<ReclamationMessage> findByReclamation_IdOrderBySentAtAsc(Long reclamationId);
}