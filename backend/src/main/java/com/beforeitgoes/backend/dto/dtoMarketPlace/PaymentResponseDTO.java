package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.PaymentMethod;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.PaymentStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class PaymentResponseDTO {

    private Long             id;
    private Long             reservationId;
    private BigDecimal       amount;
    private PaymentMethod    paymentMethod;
    private PaymentStatus    paymentStatus;
    private String           stripePaymentIntentId;
    private LocalDateTime    paymentDate;
    private LocalDateTime    createdAt;
}