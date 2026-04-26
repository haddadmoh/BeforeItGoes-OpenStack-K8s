package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.FailedReason;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DeliveryFailRequestDTO {

    @NotNull
    private FailedReason reason;

    private boolean autoReassign = true;
}
