package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import jakarta.validation.constraints.Positive;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OfferUpdateDTO {

    private String title;

    private String description;

    @Positive(message = "Le prix original doit être positif")
    private Double originalPrice;

    @Positive(message = "Le prix réduit doit être positif")
    private Double discountedPrice;

    @Positive(message = "La quantité doit être positive")
    private Integer quantityAvailable;

    private String imageUrl;

    private LocalDateTime pickupStartTime;

    private LocalDateTime pickupEndTime;

    private Category category;
}
