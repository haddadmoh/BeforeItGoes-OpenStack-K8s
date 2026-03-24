package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;

import java.util.List;

public interface WasteLotService {
    WasteLot createWasteLot(WasteLot wasteLot, Long vendorId);
    WasteLot assignRecyclePartner(Long wasteLotId, Long partnerId);
    WasteLot updateWasteLotStatus(Long wasteLotId, WasteLotStatus status);
    List<WasteLot> getAllWasteLots();
    WasteLot getWasteLotById(Long id);
    List<WasteLot> getWasteLotsByVendor(Long vendorId);
    List<WasteLot> getWasteLotsByStatus(WasteLotStatus status);
    void deleteWasteLot(Long id);
}