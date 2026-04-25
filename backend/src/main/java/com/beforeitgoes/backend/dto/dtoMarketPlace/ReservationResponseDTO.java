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
public class ReservationResponseDTO {

    private Long id;

    private Integer quantity;

    private Double totalPrice;

    private LocalDateTime reservationDate;

    private LocalDateTime pickupTime;

    private ReservationStatus status;

    private Long userId;

    private String userName;

    private Long offerId;

    private String offerTitle;

    private Double offerDiscountedPrice;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime offerPickupStartTime;

    private LocalDateTime offerPickupEndTime;

    private String paymentStatus;

    private String paymentMethod;

    private Long deliveryId;

    private String deliveryStatus;
}
