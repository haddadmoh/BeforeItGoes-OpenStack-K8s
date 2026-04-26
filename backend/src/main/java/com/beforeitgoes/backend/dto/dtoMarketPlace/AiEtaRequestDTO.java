package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Data;

@Data
public class AiEtaRequestDTO {
    private double originLat;
    private double originLng;
    private double destinationLat;
    private double destinationLng;
    private int    preparationMinutes;
}