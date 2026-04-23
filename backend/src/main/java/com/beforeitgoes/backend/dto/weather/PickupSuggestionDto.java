package com.beforeitgoes.backend.dto.weather;

public record PickupSuggestionDto(
        String bestPickupTime,
        Integer score,
        String conditionLabel,
        String conditionColor,
        boolean favorable,
        boolean available
) {
}
