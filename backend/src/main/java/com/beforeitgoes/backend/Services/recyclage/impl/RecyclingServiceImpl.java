package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.recyclage.RecyclingRecord;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.recyclage.RecyclingRecordRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.RecyclingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RecyclingServiceImpl implements RecyclingService {

    private final RecyclingRecordRepository recyclingRecordRepository;
    private final WasteLotRepository wasteLotRepository;

    @Override
    public RecyclingRecord processWaste(Long wasteLotId, Double outputQuantity, String processType) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        if (wasteLot.getStatus() != WasteLotStatus.COLLECTED) {
            throw new RuntimeException("Only COLLECTED waste lots can be processed");
        }

        if (outputQuantity == null || outputQuantity <= 0) {
            throw new RuntimeException("Output quantity must be greater than 0");
        }

        if (processType == null || processType.trim().isEmpty()) {
            throw new RuntimeException("Process type is required");
        }

        RecyclingRecord existingRecord = recyclingRecordRepository.findByWasteLotId(wasteLotId).orElse(null);
        if (existingRecord != null) {
            throw new RuntimeException("This waste lot has already been processed");
        }

        RecyclingRecord record = RecyclingRecord.builder()
                .wasteLot(wasteLot)
                .inputQuantity(wasteLot.getQuantity())
                .outputQuantity(outputQuantity)
                .processType(processType.trim())
                .build();

        wasteLot.setProcessedQuantity(wasteLot.getQuantity());
        wasteLot.setCompostProduced(outputQuantity);
        wasteLot.setStatus(WasteLotStatus.RECYCLED);
        wasteLotRepository.save(wasteLot);

        return recyclingRecordRepository.save(record);
    }

    @Override
    public RecyclingRecord getByWasteLotId(Long wasteLotId) {
        return recyclingRecordRepository.findByWasteLotId(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Recycling record not found"));
    }
}