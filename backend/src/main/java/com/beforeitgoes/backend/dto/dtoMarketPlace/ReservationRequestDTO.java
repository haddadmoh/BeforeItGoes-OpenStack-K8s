package com.beforeitgoes.backend.dto.dtoMarketPlace;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReservationRequestDTO {

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    private LocalDateTime pickupTime;

    @NotNull(message = "Offer ID is required")
    private Long offerId;

    private String        paymentMethod;

    /** Coordonnées de livraison choisies par le client sur la carte */
    private Double destLat;
    private Double destLng;

}