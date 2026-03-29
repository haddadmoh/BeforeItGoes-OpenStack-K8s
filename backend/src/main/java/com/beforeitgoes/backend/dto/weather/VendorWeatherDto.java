package com.beforeitgoes.backend.dto.weather;

public record VendorWeatherDto(
        Long vendorId,
        String vendorName,
        WeatherSummaryDto weather,
        PickupSuggestionDto pickupSuggestion
) {
}
