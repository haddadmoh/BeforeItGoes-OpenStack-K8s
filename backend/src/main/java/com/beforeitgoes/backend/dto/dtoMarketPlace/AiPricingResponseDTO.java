package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AiPricingResponseDTO {
    private Long   offerId;
    private String offerTitle;
    private double currentPrice;
    private double suggestedPrice;
    private double changePercent;
    private String reason;
    private String demandLevel;   // LOW / MEDIUM / HIGH
    private boolean peakHours;
}