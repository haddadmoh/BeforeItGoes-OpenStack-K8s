package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** WebSocket payload broadcast on /topic/tracking/{deliveryId} */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LivreurPositionDTO {

    private Long           livreurId;
    private Long           deliveryId;
    private Double         latitude;
    private Double         longitude;
    private LocalDateTime  timestamp;
    private DeliveryStatus deliveryStatus;

    /** Remaining distance to client in km */
    private Double         remainingDistanceKm;

    /** Estimated minutes until arrival (travel time only, no prep) */
    private Long           etaMinutes;

    /** 0–100 based on initialDistanceKm vs remaining */
    private Integer        progressPercent;
}
