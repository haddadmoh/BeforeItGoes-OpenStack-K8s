package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class PaymentIntentResponseDTO {

    private String       clientSecret;
    private String       paymentIntentId;
    private BigDecimal   amount;
    private String       currency;
    private Long         reservationId;
}