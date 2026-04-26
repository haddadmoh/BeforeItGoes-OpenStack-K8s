package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OfferRequestDTO {

    @NotBlank(message = "Le titre est obligatoire")
    private String title;

    private String description;

    @Positive(message = "Le prix original doit être positif")
    private Double originalPrice;

    @Positive(message = "Le prix réduit doit être positif")
    private Double discountedPrice;

    @NotNull(message = "La quantité disponible est obligatoire")
    @Positive(message = "La quantité doit être positive")
    private Integer quantityAvailable;

    private String imageUrl;

    private LocalDateTime pickupStartTime;

    private LocalDateTime pickupEndTime;

    @NotNull(message = "La catégorie est obligatoire")
    private Category category;
}