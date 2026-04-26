package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryManStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DriverStatusRequestDTO {

    @NotNull
    private DeliveryManStatus status;

    /** Optional GPS position update at the same time */
    private Double latitude;
    private Double longitude;
}
