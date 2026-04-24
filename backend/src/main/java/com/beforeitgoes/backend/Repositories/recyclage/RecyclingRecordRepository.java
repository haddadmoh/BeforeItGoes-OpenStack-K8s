package com.beforeitgoes.backend.Repositories.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.RecyclingRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RecyclingRecordRepository extends JpaRepository<RecyclingRecord, Long> {
    Optional<RecyclingRecord> findByWasteLotId(Long wasteLotId);
}