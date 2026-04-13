package com.beforeitgoes.backend.dto.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.TreatmentType;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class TreatmentEstimateResponse {

    private Double processableQuantity;
    private Double estimatedRejectedQuantity;
    private Double estimatedOutputQuantity;
    private Integer estimatedDurationDays;
    private Double estimatedCo2SavedKg;
    private TreatmentType recommendedTreatment;
    private String recommendationReason;

    private Double weatherAdjustedFactor;
    private Double averageTemperature;
    private Double averageHumidity;
    private Double precipitationMm;
}