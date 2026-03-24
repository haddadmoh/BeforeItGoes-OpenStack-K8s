package com.beforeitgoes.backend.Repositories.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.Collection;
import com.beforeitgoes.backend.Entities.recyclage.CollectionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CollectionRepository extends JpaRepository<Collection, Long> {
    List<Collection> findByStatus(CollectionStatus status);
    List<Collection> findByRecyclePartnerId(Long recyclePartnerId);
    Optional<Collection> findByWasteLotId(Long wasteLotId);
}