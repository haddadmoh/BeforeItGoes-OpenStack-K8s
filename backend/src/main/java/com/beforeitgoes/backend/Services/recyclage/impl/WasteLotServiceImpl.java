package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.Collection;
import com.beforeitgoes.backend.Entities.recyclage.CollectionStatus;
import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import com.beforeitgoes.backend.Entities.recyclage.RecyclingRecord;
import com.beforeitgoes.backend.Entities.recyclage.TreatmentType;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Entities.recyclage.WasteType;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CollectionRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CompostDeliveryRepository;
import com.beforeitgoes.backend.Repositories.recyclage.RecyclingRecordRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotService;
import com.beforeitgoes.backend.Services.recyclage.WeatherService;
import com.beforeitgoes.backend.dto.recyclage.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WasteLotServiceImpl implements WasteLotService {

    private final WasteLotRepository wasteLotRepository;
    private final UserRepository userRepository;
    private final CollectionRepository collectionRepository;
    private final RecyclingRecordRepository recyclingRecordRepository;
    private final CompostDeliveryRepository compostDeliveryRepository;
    private final WeatherService weatherService;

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

        if (existing.getStatus() != WasteLotStatus.DECLARED) {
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

        if (existing.getStatus() != WasteLotStatus.DECLARED) {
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
                        WasteLotStatus.SORTED,
                        WasteLotStatus.ESTIMATED,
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

                .inputQuantity(recyclingRecord != null ? recyclingRecord.getInputQuantity() : wasteLot.getQuantity())
                .outputQuantity(recyclingRecord != null ? recyclingRecord.getOutputQuantity() : wasteLot.getActualOutputQuantity())
                .compostProduced(wasteLot.getCompostProduced())
                .processType(recyclingRecord != null ? recyclingRecord.getProcessType() : (wasteLot.getTreatmentType() != null ? wasteLot.getTreatmentType().name() : null))
                .finalStatus(wasteLot.getStatus() != null ? wasteLot.getStatus().name() : null)

                .vendorName(wasteLot.getVendor() != null ? wasteLot.getVendor().getFullName() : null)
                .vendorEmail(wasteLot.getVendor() != null ? wasteLot.getVendor().getEmail() : null)

                .partnerName(wasteLot.getRecyclePartner() != null ? wasteLot.getRecyclePartner().getFullName() : null)
                .partnerEmail(wasteLot.getRecyclePartner() != null ? wasteLot.getRecyclePartner().getEmail() : null)

                .declaredAt(wasteLot.getCreatedAt())
                .processedAt(recyclingRecord != null ? recyclingRecord.getProcessedAt() : wasteLot.getTreatmentCompletedAt())
                .deliveredAt(compostDelivery != null ? compostDelivery.getDeliveredAt() : wasteLot.getDeliveredAt())

                .declaredQuantity(wasteLot.getQuantity())
                .collectedQuantity(wasteLot.getCollectedQuantity())
                .contaminationRate(wasteLot.getContaminationRate())

                .estimatedProcessableQuantity(wasteLot.getEstimatedProcessableQuantity())
                .estimatedRejectedQuantity(wasteLot.getEstimatedRejectedQuantity())
                .estimatedOutputQuantity(wasteLot.getEstimatedOutputQuantity())
                .estimatedDurationDays(wasteLot.getEstimatedDurationDays())
                .estimatedCo2SavedKg(wasteLot.getEstimatedCo2SavedKg())

                .recommendedTreatment(wasteLot.getRecommendedTreatment() != null ? wasteLot.getRecommendedTreatment().name() : null)
                .recommendationReason(wasteLot.getRecommendationReason())

                .actualTreatmentType(wasteLot.getTreatmentType() != null ? wasteLot.getTreatmentType().name() : null)
                .actualProcessedQuantity(wasteLot.getProcessedQuantity())
                .actualOutputQuantity(wasteLot.getActualOutputQuantity())

                .weatherAdjustedFactor(wasteLot.getWeatherAdjustedFactor())
                .averageTemperature(wasteLot.getAverageTemperature())
                .averageHumidity(wasteLot.getAverageHumidity())
                .precipitationMm(wasteLot.getPrecipitationMm())

                .deliveryDestination(wasteLot.getDeliveryDestination())
                .build();
    }

    @Override
    public WasteLot confirmCollection(Long wasteLotId, CollectionConfirmationRequest request) {
        WasteLot lot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found with id: " + wasteLotId));

        if (lot.getStatus() != WasteLotStatus.COLLECTION_PLANNED) {
            throw new RuntimeException("Collection can only be confirmed when status is COLLECTION_PLANNED");
        }

        if (request.getCollectedQuantity() == null || request.getCollectedQuantity() <= 0) {
            throw new RuntimeException("Collected quantity must be greater than 0");
        }

        lot.setCollectedQuantity(request.getCollectedQuantity());
        lot.setCollectionNotes(request.getCollectionNotes());
        lot.setCollectionDate(LocalDateTime.now());
        lot.setStatus(WasteLotStatus.COLLECTED);

        return wasteLotRepository.save(lot);
    }

    @Override
    public WasteLot sortWasteLot(Long wasteLotId, WasteSortingRequest request) {
        WasteLot lot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found with id: " + wasteLotId));

        if (lot.getStatus() != WasteLotStatus.COLLECTED) {
            throw new RuntimeException("Sorting can only be done when status is COLLECTED");
        }

        if (request.getContaminationRate() == null || request.getContaminationRate() < 0 || request.getContaminationRate() > 1) {
            throw new RuntimeException("Contamination rate must be between 0 and 1");
        }

        if (request.getMoistureLevel() == null) {
            throw new RuntimeException("Moisture level is required");
        }

        lot.setContaminationRate(request.getContaminationRate());
        lot.setMoistureLevel(request.getMoistureLevel());
        lot.setSortingNotes(request.getSortingNotes());
        lot.setStatus(WasteLotStatus.SORTED);

        return wasteLotRepository.save(lot);
    }

    @Override
    public TreatmentEstimateResponse estimateTreatment(Long wasteLotId) {
        WasteLot lot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found with id: " + wasteLotId));

        if (lot.getStatus() != WasteLotStatus.SORTED) {
            throw new RuntimeException("Treatment estimation can only be done when status is SORTED");
        }

        if (lot.getCollectedQuantity() == null || lot.getCollectedQuantity() <= 0) {
            throw new RuntimeException("Collected quantity is required before estimation");
        }

        if (lot.getContaminationRate() == null || lot.getContaminationRate() < 0 || lot.getContaminationRate() > 1) {
            throw new RuntimeException("Contamination rate must be between 0 and 1");
        }

        double collectedQuantity = lot.getCollectedQuantity();
        double contaminationRate = lot.getContaminationRate();

        double processableQuantity = collectedQuantity * (1 - contaminationRate);
        double rejectedQuantity = collectedQuantity - processableQuantity;

        double baseYieldFactor = getYieldFactor(lot.getWasteType());
        int baseDurationDays = getEstimatedDurationDays(lot.getWasteType());
        double co2Factor = 0.5;

        WeatherAdjustmentData weatherData = weatherService.getWeatherAdjustment();

        double adjustedYieldFactor = baseYieldFactor * weatherData.getWeatherFactor();
        int adjustedDurationDays = (int) Math.round(baseDurationDays / weatherData.getWeatherFactor());

        double estimatedOutputQuantity = processableQuantity * adjustedYieldFactor;
        double estimatedCo2SavedKg = processableQuantity * co2Factor;

        TreatmentType recommendedTreatment = getRecommendedTreatment(lot.getWasteType(), contaminationRate);
        String recommendationReason = getRecommendationReason(lot.getWasteType(), contaminationRate);

        lot.setEstimatedProcessableQuantity(round(processableQuantity));
        lot.setEstimatedRejectedQuantity(round(rejectedQuantity));
        lot.setEstimatedOutputQuantity(round(estimatedOutputQuantity));
        lot.setEstimatedDurationDays(adjustedDurationDays);
        lot.setEstimatedCo2SavedKg(round(estimatedCo2SavedKg));
        lot.setRecommendedTreatment(recommendedTreatment);
        lot.setRecommendationReason(recommendationReason);
        lot.setWeatherAdjustedFactor(weatherData.getWeatherFactor());
        lot.setAverageTemperature(weatherData.getAverageTemperature());
        lot.setAverageHumidity(weatherData.getAverageHumidity());
        lot.setPrecipitationMm(weatherData.getPrecipitationMm());
        lot.setStatus(WasteLotStatus.ESTIMATED);

        wasteLotRepository.save(lot);

        return TreatmentEstimateResponse.builder()
                .processableQuantity(round(processableQuantity))
                .estimatedRejectedQuantity(round(rejectedQuantity))
                .estimatedOutputQuantity(round(estimatedOutputQuantity))
                .estimatedDurationDays(adjustedDurationDays)
                .estimatedCo2SavedKg(round(estimatedCo2SavedKg))
                .recommendedTreatment(recommendedTreatment)
                .recommendationReason(recommendationReason)
                .weatherAdjustedFactor(weatherData.getWeatherFactor())
                .averageTemperature(weatherData.getAverageTemperature())
                .averageHumidity(weatherData.getAverageHumidity())
                .precipitationMm(weatherData.getPrecipitationMm())
                .build();
    }

    private double getYieldFactor(WasteType wasteType) {
        if (wasteType == null) {
            return 0.22;
        }

        return switch (wasteType) {
            case ORGANIC_FOOD -> 0.30;
            case NON_ORGANIC -> 0.10;
            case OTHER -> 0.18;
        };
    }

    private int getEstimatedDurationDays(WasteType wasteType) {
        if (wasteType == null) {
            return 32;
        }

        return switch (wasteType) {
            case ORGANIC_FOOD -> 30;
            case NON_ORGANIC -> 20;
            case OTHER -> 28;
        };
    }

    private TreatmentType getRecommendedTreatment(WasteType wasteType, double contaminationRate) {
        if (contaminationRate > 0.40) {
            return TreatmentType.PARTIAL_REJECTION;
        }

        if (wasteType == null) {
            return TreatmentType.SECONDARY_RECYCLING;
        }

        return switch (wasteType) {
            case ORGANIC_FOOD -> TreatmentType.COMPOSTING;
            case NON_ORGANIC -> TreatmentType.SECONDARY_RECYCLING;
            case OTHER -> TreatmentType.SECONDARY_RECYCLING;
        };
    }

    private String getRecommendationReason(WasteType wasteType, double contaminationRate) {
        if (contaminationRate > 0.40) {
            return "High contamination rate detected, so partial rejection is recommended.";
        }

        if (wasteType == null) {
            return "Waste type is undefined, so secondary recycling is recommended by default.";
        }

        return switch (wasteType) {
            case ORGANIC_FOOD -> "Organic food waste with acceptable contamination level is suitable for composting.";
            case NON_ORGANIC -> "Non-organic waste is more suitable for secondary recycling than composting.";
            case OTHER -> "This waste type is less suitable for composting, so secondary recycling is recommended.";
        };
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    @Override
    public WasteLot startTreatment(Long wasteLotId, StartTreatmentRequest request) {
        WasteLot lot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found with id: " + wasteLotId));

        if (lot.getStatus() != WasteLotStatus.ESTIMATED) {
            throw new RuntimeException("Treatment can only be started when status is ESTIMATED");
        }

        TreatmentType selectedTreatment = request.getTreatmentType();

        if (selectedTreatment == null) {
            selectedTreatment = lot.getRecommendedTreatment();
        }

        if (selectedTreatment == null) {
            throw new RuntimeException("Treatment type is required");
        }

        lot.setTreatmentType(selectedTreatment);
        lot.setProcessingNotes(request.getProcessingNotes());
        lot.setTreatmentStartedAt(LocalDateTime.now());
        lot.setStatus(WasteLotStatus.PROCESSING);

        return wasteLotRepository.save(lot);

    }

    @Override
    public WasteLot completeTreatment(Long wasteLotId, CompleteTreatmentRequest request) {
        WasteLot lot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found with id: " + wasteLotId));

        if (lot.getStatus() != WasteLotStatus.PROCESSING) {
            throw new RuntimeException("Treatment can only be completed when status is PROCESSING");
        }

        if (request.getProcessedQuantity() == null || request.getProcessedQuantity() <= 0) {
            throw new RuntimeException("Processed quantity must be greater than 0");
        }

        if (request.getActualOutputQuantity() == null || request.getActualOutputQuantity() < 0) {
            throw new RuntimeException("Actual output quantity must be greater than or equal to 0");
        }

        lot.setProcessedQuantity(request.getProcessedQuantity());
        lot.setActualOutputQuantity(request.getActualOutputQuantity());

        String existingNotes = lot.getProcessingNotes() == null ? "" : lot.getProcessingNotes();
        String newNotes = request.getProcessingNotes() == null ? "" : request.getProcessingNotes();

        if (!newNotes.isBlank()) {
            if (!existingNotes.isBlank()) {
                lot.setProcessingNotes(existingNotes + "\n" + newNotes);
            } else {
                lot.setProcessingNotes(newNotes);
            }
        }

        if (lot.getTreatmentType() == TreatmentType.COMPOSTING) {
            lot.setCompostProduced(request.getActualOutputQuantity());
        }

        lot.setTreatmentCompletedAt(LocalDateTime.now());
        lot.setStatus(WasteLotStatus.RECYCLED);

        return wasteLotRepository.save(lot);
    }

    @Override
    public WasteLot deliverWasteLot(Long wasteLotId, DeliverWasteLotRequest request) {
        WasteLot lot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found with id: " + wasteLotId));

        if (lot.getStatus() != WasteLotStatus.RECYCLED) {
            throw new RuntimeException("Waste lot can only be delivered when status is RECYCLED");
        }

        lot.setDeliveryDestination(request.getDeliveryDestination());
        lot.setDeliveredAt(LocalDateTime.now());
        lot.setStatus(WasteLotStatus.DELIVERED);

        return wasteLotRepository.save(lot);
    }
}