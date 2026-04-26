package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryStatus;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SimulationLocationDTO {
    private Long           deliveryId;
    private Double         latitude;
    private Double         longitude;
    private int            currentStep;
    private int            totalSteps;
    private int            progressPercent;
    private long           etaMinutes;
    private boolean        simulationActive;
    private DeliveryStatus deliveryStatus;
}
