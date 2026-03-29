package com.beforeitgoes.backend.Repositories.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.WasteLotMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WasteLotMessageRepository extends JpaRepository<WasteLotMessage, Long> {
    List<WasteLotMessage> findByWasteLotIdOrderBySentAtAsc(Long wasteLotId);
    Optional<WasteLotMessage> findTopByWasteLotIdOrderBySentAtDesc(Long wasteLotId);
    Optional<WasteLotMessage> findTopByWasteLotIdAndSenderIdNotOrderBySentAtDesc(Long wasteLotId, Long senderId);
}