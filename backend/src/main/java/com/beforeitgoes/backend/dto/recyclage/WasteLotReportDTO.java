package com.beforeitgoes.backend.dto.recyclage;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WasteLotReportDTO {

    private Long wasteLotId;
    private String wasteType;

    private Double inputQuantity;
    private Double outputQuantity;
    private Double compostProduced;
    private String processType;
    private String finalStatus;

    private String vendorName;
    private String vendorEmail;
    private String partnerName;
    private String partnerEmail;

    private LocalDateTime declaredAt;
    private LocalDateTime processedAt;
    private LocalDateTime deliveredAt;

    private Double declaredQuantity;
    private Double collectedQuantity;
    private Double contaminationRate;

    private Double estimatedProcessableQuantity;
    private Double estimatedRejectedQuantity;
    private Double estimatedOutputQuantity;
    private Integer estimatedDurationDays;
    private Double estimatedCo2SavedKg;

    private String recommendedTreatment;
    private String recommendationReason;

    private String actualTreatmentType;
    private Double actualProcessedQuantity;
    private Double actualOutputQuantity;

    private Double weatherAdjustedFactor;
    private Double averageTemperature;
    private Double averageHumidity;
    private Double precipitationMm;

    private String deliveryDestination;
}