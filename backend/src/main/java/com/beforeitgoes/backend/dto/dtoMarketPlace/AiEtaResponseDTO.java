package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AiEtaResponseDTO {
    private double distanceKm;
    private long   baseDurationMinutes;
    private int    preparationMinutes;
    private long   finalEtaMinutes;
    private String finalEtaFormatted;
    private String explanation;
    private String routingMethod;
}
