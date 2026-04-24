package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.dto.recyclage.*;

import java.util.List;

public interface WasteLotService {
    WasteLot createWasteLot(WasteLot wasteLot, Long vendorId);
    List<WasteLot> getWasteLotsByRecyclePartner(Long recyclePartnerId);
    List<WasteLot> getProcessableWasteLotsByRecyclePartner(Long recyclePartnerId);
    WasteLot updateWasteLotStatus(Long wasteLotId, WasteLotStatus status);
    List<WasteLot> getAllWasteLots();
    WasteLot getWasteLotById(Long id);
    List<WasteLot> getWasteLotsByVendor(Long vendorId);
    List<WasteLot> getWasteLotsByStatus(WasteLotStatus status);
    WasteLot updateWasteLot(Long id, WasteLot updatedWasteLot, Long vendorId);
    void deleteWasteLotByVendor(Long id, Long vendorId);

    WasteLot claimWasteLot(Long wasteLotId, Long partnerId);
    WasteLot assignPartner(Long wasteLotId, Long partnerId);

    WasteLotReportDTO getWasteLotReport(Long wasteLotId);

    WasteLot confirmCollection(Long wasteLotId, CollectionConfirmationRequest request);
    WasteLot sortWasteLot(Long wasteLotId, WasteSortingRequest request);
    TreatmentEstimateResponse estimateTreatment(Long wasteLotId);

    WasteLot startTreatment(Long wasteLotId, StartTreatmentRequest request);
    WasteLot completeTreatment(Long wasteLotId, CompleteTreatmentRequest request);

    WasteLot deliverWasteLot(Long wasteLotId, DeliverWasteLotRequest request);
}