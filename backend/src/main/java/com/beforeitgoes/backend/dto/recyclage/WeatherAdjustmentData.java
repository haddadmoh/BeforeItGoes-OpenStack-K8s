package com.beforeitgoes.backend.dto.recyclage;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WeatherAdjustmentData {
    private Double averageTemperature;
    private Double averageHumidity;
    private Double precipitationMm;
    private Double weatherFactor;
}
