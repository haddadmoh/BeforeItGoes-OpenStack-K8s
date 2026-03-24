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
            throw new RuntimeException("Waste lot must be COLLECTED before processing");
        }

        wasteLot.setStatus(WasteLotStatus.PROCESSING);
        wasteLotRepository.save(wasteLot);

        RecyclingRecord record = RecyclingRecord.builder()
                .wasteLot(wasteLot)
                .inputQuantity(wasteLot.getQuantity())
                .outputQuantity(outputQuantity)
                .processType(processType)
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