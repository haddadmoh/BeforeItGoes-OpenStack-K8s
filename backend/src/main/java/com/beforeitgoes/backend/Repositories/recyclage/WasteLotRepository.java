package com.beforeitgoes.backend.Repositories.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Entities.recyclage.WasteType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WasteLotRepository extends JpaRepository<WasteLot, Long> {
    List<WasteLot> findByStatus(WasteLotStatus status);
    List<WasteLot> findByWasteType(WasteType wasteType);
    List<WasteLot> findByVendorId(Long vendorId);
    List<WasteLot> findByRecyclePartnerId(Long recyclePartnerId);
    List<WasteLot> findByRecyclePartnerIdAndStatusIn(Long recyclePartnerId, List<WasteLotStatus> statuses);}