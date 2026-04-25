package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReservationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReservationStatusEventDTO {

    private Long              reservationId;
    private ReservationStatus newStatus;
    private String            offerTitle;
    private String            message;
    private LocalDateTime     timestamp;
}
