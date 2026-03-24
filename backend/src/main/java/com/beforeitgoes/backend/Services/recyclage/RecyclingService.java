package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.RecyclingRecord;

public interface RecyclingService {
    RecyclingRecord processWaste(Long wasteLotId, Double outputQuantity, String processType);
    RecyclingRecord getByWasteLotId(Long wasteLotId);
}