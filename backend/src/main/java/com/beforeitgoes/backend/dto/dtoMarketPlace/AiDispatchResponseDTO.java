package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AiDispatchResponseDTO {
    private Long   deliveryId;
    private Long   driverId;
    private String driverName;
    private double driverRating;
    private double distanceKm;
    private long   durationMinutes;
    private double deliveryFee;
    private String routeExplanation;
    private String selectionReason;
}