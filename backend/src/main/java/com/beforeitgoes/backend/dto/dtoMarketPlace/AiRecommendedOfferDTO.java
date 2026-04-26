package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AiRecommendedOfferDTO {
    private Long   offerId;
    private String title;
    private String category;
    private double discountedPrice;
    private double score;
    private String imageUrl;
    private String vendorName;
    private String matchReason;
}