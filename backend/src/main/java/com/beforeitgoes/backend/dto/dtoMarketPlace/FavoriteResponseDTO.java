package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Category;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class FavoriteResponseDTO {

    private Long            id;            // id du favori
    private LocalDateTime   createdAt;     // date d'ajout aux favoris

    // ── Infos de l'offre ──────────────────────────────────
    private Long            offerId;
    private String          offerTitle;
    private String          offerDescription;
    private Double          originalPrice;
    private Double          discountedPrice;
    private String          imageUrl;
    private OfferStatus     status;
    private Category        category;
    private LocalDateTime   pickupStartTime;
    private LocalDateTime   pickupEndTime;
    private Long            vendorId;
    private long            favoriteCount;  // nombre total de favoris pour cette offre
}