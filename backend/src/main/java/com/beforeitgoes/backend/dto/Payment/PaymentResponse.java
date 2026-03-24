package com.beforeitgoes.backend.dto.Payment;

public record PaymentResponse(
        String id,
        String clientSecret,
        Long amount,
        String currency
) {}