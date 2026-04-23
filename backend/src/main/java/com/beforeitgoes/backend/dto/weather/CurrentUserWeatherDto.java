package com.beforeitgoes.backend.dto.weather;

public record CurrentUserWeatherDto(
        Long userId,
        String city,
        WeatherSummaryDto weather
) {
}
