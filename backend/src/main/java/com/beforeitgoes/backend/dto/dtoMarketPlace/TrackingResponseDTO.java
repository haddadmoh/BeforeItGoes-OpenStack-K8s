package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

/** Full tracking snapshot returned by GET /deliveries/{id}/tracking */
@Data
@Builder
public class TrackingResponseDTO {

    private Long           deliveryId;
    private DeliveryStatus status;

    // Driver position
    private Double         livreurLat;
    private Double         livreurLng;
    private String         livreurName;
    private Double         livreurRating;

    // Destination
    private Double         clientLat;
    private Double         clientLng;

    // Progress
    private Double         totalDistanceKm;
    private Double         remainingDistanceKm;
    private Integer        progressPercent;

    // ETA
    private LocalDateTime  estimatedDeliveryTime;
    private Long           etaMinutes;

    // Pricing
    private Double         deliveryFee;
    private String         zoneName;

    // Rating (visible after DELIVERED)
    private Integer        clientRating;
}
