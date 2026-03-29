package com.beforeitgoes.backend.dto.weather;

public record WeatherSummaryDto(
        String city,
        Double temperature,
        Double windSpeed,
        String conditionLabel,
        boolean favorable,
        String bestPickupTime
) {
}
