package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.Collection;
import com.beforeitgoes.backend.Entities.recyclage.CollectionStatus;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CollectionRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import com.beforeitgoes.backend.Entities.recyclage.RecyclingRecord;
import com.beforeitgoes.backend.dto.recyclage.WasteLotReportDTO;
import com.beforeitgoes.backend.Repositories.recyclage.CompostDeliveryRepository;
import com.beforeitgoes.backend.Repositories.recyclage.RecyclingRecordRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WasteLotServiceImpl implements WasteLotService {

    private final WasteLotRepository wasteLotRepository;
    private final UserRepository userRepository;
    private final CollectionRepository collectionRepository;
    private final RecyclingRecordRepository recyclingRecordRepository;
    private final CompostDeliveryRepository compostDeliveryRepository;

    @Override
    public WasteLot createWasteLot(WasteLot wasteLot, Long vendorId) {
        User vendor = userRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        wasteLot.setVendor(vendor);
        wasteLot.setStatus(WasteLotStatus.DECLARED);

        return wasteLotRepository.save(wasteLot);
    }

    @Override
    public WasteLot updateWasteLotStatus(Long wasteLotId, WasteLotStatus status) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        wasteLot.setStatus(status);
        return wasteLotRepository.save(wasteLot);
    }

    @Override
    public List<WasteLot> getAllWasteLots() {
        return wasteLotRepository.findAll();
    }

    @Override
    public WasteLot getWasteLotById(Long id) {
        return wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));
    }

    @Override
    public List<WasteLot> getWasteLotsByVendor(Long vendorId) {
        return wasteLotRepository.findByVendorId(vendorId);
    }

    @Override
    public List<WasteLot> getWasteLotsByStatus(WasteLotStatus status) {
        return wasteLotRepository.findByStatus(status);
    }

    @Override
    public WasteLot updateWasteLot(Long id, WasteLot updated, Long vendorId) {
        WasteLot existing = wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        if (!existing.getVendor().getId().equals(vendorId)) {
            throw new RuntimeException("Unauthorized");
        }

        if (existing.getStatus() != WasteLotStatus.DECLARED &&
                existing.getStatus() != WasteLotStatus.ASSIGNED) {
            throw new RuntimeException("Cannot modify this waste lot at this stage");
        }

        existing.setWasteType(updated.getWasteType());
        existing.setQuantity(updated.getQuantity());
        existing.setDescription(updated.getDescription());

        return wasteLotRepository.save(existing);
    }

    @Override
    public void deleteWasteLotByVendor(Long id, Long vendorId) {
        WasteLot existing = wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        if (!existing.getVendor().getId().equals(vendorId)) {
            throw new RuntimeException("Unauthorized");
        }

        if (existing.getStatus() != WasteLotStatus.DECLARED &&
                existing.getStatus() != WasteLotStatus.ASSIGNED) {
            throw new RuntimeException("Cannot delete this waste lot");
        }

        wasteLotRepository.delete(existing);
    }

    @Override
    public List<WasteLot> getWasteLotsByRecyclePartner(Long recyclePartnerId) {
        return wasteLotRepository.findByRecyclePartnerId(recyclePartnerId);
    }

    @Override
    public List<WasteLot> getProcessableWasteLotsByRecyclePartner(Long recyclePartnerId) {
        return wasteLotRepository.findByRecyclePartnerIdAndStatusIn(
                recyclePartnerId,
                List.of(
                        WasteLotStatus.COLLECTED,
                        WasteLotStatus.PROCESSING,
                        WasteLotStatus.RECYCLED
                )
        );
    }

    @Override
    public WasteLot assignPartner(Long wasteLotId, Long partnerId) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        if (wasteLot.getStatus() != WasteLotStatus.DECLARED) {
            throw new RuntimeException("Only DECLARED waste lots can be assigned");
        }

        collectionRepository.findByWasteLotId(wasteLotId).ifPresent(existing -> {
            throw new RuntimeException("A collection already exists for this waste lot");
        });

        wasteLot.setRecyclePartner(partner);
        wasteLot.setStatus(WasteLotStatus.COLLECTION_PLANNED);
        WasteLot savedWasteLot = wasteLotRepository.save(wasteLot);

        Collection collection = Collection.builder()
                .wasteLot(savedWasteLot)
                .recyclePartner(partner)
                .status(CollectionStatus.PLANNED)
                .build();

        collectionRepository.save(collection);

        return savedWasteLot;
    }

    @Override
    public WasteLot claimWasteLot(Long wasteLotId, Long partnerId) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        if (wasteLot.getStatus() != WasteLotStatus.DECLARED) {
            throw new RuntimeException("Only DECLARED waste lots can be claimed");
        }

        if (wasteLot.getRecyclePartner() != null) {
            throw new RuntimeException("This waste lot is already claimed");
        }

        collectionRepository.findByWasteLotId(wasteLotId).ifPresent(existing -> {
            throw new RuntimeException("A collection already exists for this waste lot");
        });

        wasteLot.setRecyclePartner(partner);
        wasteLot.setStatus(WasteLotStatus.COLLECTION_PLANNED);
        WasteLot savedWasteLot = wasteLotRepository.save(wasteLot);

        Collection collection = Collection.builder()
                .wasteLot(savedWasteLot)
                .recyclePartner(partner)
                .status(CollectionStatus.PLANNED)
                .build();

        collectionRepository.save(collection);

        return savedWasteLot;
    }

    @Override
    public WasteLotReportDTO getWasteLotReport(Long wasteLotId) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        RecyclingRecord recyclingRecord = recyclingRecordRepository.findByWasteLotId(wasteLotId)
                .orElse(null);

        CompostDelivery compostDelivery = compostDeliveryRepository
                .findTopByWasteLotIdOrderByDeliveredAtDesc(wasteLotId)
                .orElse(null);

        return WasteLotReportDTO.builder()
                .wasteLotId(wasteLot.getId())
                .wasteType(wasteLot.getWasteType() != null ? wasteLot.getWasteType().name() : null)
                .inputQuantity(
                        recyclingRecord != null
                                ? recyclingRecord.getInputQuantity()
                                : wasteLot.getQuantity()
                )
                .outputQuantity(
                        recyclingRecord != null
                                ? recyclingRecord.getOutputQuantity()
                                : null
                )
                .compostProduced(wasteLot.getCompostProduced())
                .processType(
                        recyclingRecord != null
                                ? recyclingRecord.getProcessType()
                                : null
                )
                .finalStatus(wasteLot.getStatus() != null ? wasteLot.getStatus().name() : null)

                .vendorName(wasteLot.getVendor() != null ? wasteLot.getVendor().getFullName() : null)
                .vendorEmail(wasteLot.getVendor() != null ? wasteLot.getVendor().getEmail() : null)

                .partnerName(wasteLot.getRecyclePartner() != null ? wasteLot.getRecyclePartner().getFullName() : null)
                .partnerEmail(wasteLot.getRecyclePartner() != null ? wasteLot.getRecyclePartner().getEmail() : null)

                .declaredAt(wasteLot.getCreatedAt())
                .processedAt(recyclingRecord != null ? recyclingRecord.getProcessedAt() : null)
                .deliveredAt(compostDelivery != null ? compostDelivery.getDeliveredAt() : null)
                .build();
    }
}