package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class OfferReviewResponseDTO {
    private Long id;
    private Long offerId;
    private String offerTitle;
    private Long reservationId;
    private Long clientId;
    private String clientName;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
    private Double offerAverageRating;
    private Long offerReviewCount;
}
