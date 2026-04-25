package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryStatus;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.FailedReason;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class DeliveryResponseDTO {

    private Long           id;
    private Long           reservationId;

    // Driver
    private Long           livreurId;
    private String         livreurName;
    private Double         livreurLat;
    private Double         livreurLng;
    private Double         livreurRating;

    // Destination
    private Double         clientLat;
    private Double         clientLng;

    // Zone
    private Long           zoneId;
    private String         zoneName;

    // Delivery state
    private DeliveryStatus status;
    private Double         distanceKm;
    private Double         initialDistanceKm;
    private Integer        progressPercent;
    private Double         deliveryFee;
    private Integer        preparationTimeMinutes;

    // Failure
    private FailedReason   failedReason;
    private Long           reassignedToDeliveryId;

    // Rating
    private Integer        clientRating;
    private String         clientRatingComment;
    private LocalDateTime  ratedAt;

    // Timing
    private LocalDateTime  estimatedDeliveryTime;
    private LocalDateTime  actualDeliveryTime;
    private LocalDateTime  createdAt;
}
