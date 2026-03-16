package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OfferResponseDTO {

    private Long id;

    private String title;

    private String description;

    private Double originalPrice;

    private Double discountedPrice;

    private Integer quantityAvailable;

    private String imageUrl;

    private LocalDateTime pickupStartTime;

    private LocalDateTime pickupEndTime;

    private Category category;

    private OfferStatus status;

    private Long vendorId;

    private LocalDateTime createdAt;
}
