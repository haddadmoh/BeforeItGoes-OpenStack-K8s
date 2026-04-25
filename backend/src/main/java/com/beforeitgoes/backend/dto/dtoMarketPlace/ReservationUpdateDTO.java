package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReservationStatus;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReservationUpdateDTO {

    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    private LocalDateTime pickupTime;

    private ReservationStatus status;
}