package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.dto.recyclage.WeatherAdjustmentData;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class WeatherService {

    private final RestTemplate restTemplate;

    @Value("${weather.default.latitude}")
    private double defaultLatitude;

    @Value("${weather.default.longitude}")
    private double defaultLongitude;

    public WeatherService(RestTemplateBuilder builder) {
        this.restTemplate = builder.build();
    }

    public WeatherAdjustmentData getWeatherAdjustment() {
        String url = "https://api.open-meteo.com/v1/forecast"
                + "?latitude=" + defaultLatitude
                + "&longitude=" + defaultLongitude
                + "&hourly=temperature_2m,relative_humidity_2m,precipitation"
                + "&forecast_days=1"
                + "&timezone=auto";

        Map<String, Object> response = restTemplate.getForObject(url, Map.class);

        if (response == null || !response.containsKey("hourly")) {
            return new WeatherAdjustmentData(25.0, 60.0, 0.0, 1.0);
        }

        Map<String, Object> hourly = (Map<String, Object>) response.get("hourly");

        List<Number> temperatures = (List<Number>) hourly.get("temperature_2m");
        List<Number> humidities = (List<Number>) hourly.get("relative_humidity_2m");
        List<Number> precipitations = (List<Number>) hourly.get("precipitation");

        double avgTemp = average(temperatures);
        double avgHumidity = average(humidities);
        double totalPrecipitation = sum(precipitations);

        double weatherFactor = calculateWeatherFactor(avgTemp, avgHumidity, totalPrecipitation);

        return new WeatherAdjustmentData(
                round(avgTemp),
                round(avgHumidity),
                round(totalPrecipitation),
                weatherFactor
        );
    }

    private double calculateWeatherFactor(double avgTemp, double avgHumidity, double precipitationMm) {
        double factor = 1.0;

        if (avgTemp < 10) {
            factor -= 0.20;
        } else if (avgTemp < 20) {
            factor -= 0.10;
        } else if (avgTemp <= 30) {
            factor += 0.05;
        } else if (avgTemp > 35) {
            factor -= 0.10;
        }

        if (avgHumidity > 80) {
            factor -= 0.10;
        } else if (avgHumidity >= 40 && avgHumidity <= 70) {
            factor += 0.05;
        }

        if (precipitationMm > 10) {
            factor -= 0.10;
        }

        if (factor < 0.70) {
            factor = 0.70;
        }

        if (factor > 1.10) {
            factor = 1.10;
        }

        return round(factor);
    }

    private double average(List<Number> values) {
        if (values == null || values.isEmpty()) {
            return 0.0;
        }
        return values.stream().mapToDouble(Number::doubleValue).average().orElse(0.0);
    }

    private double sum(List<Number> values) {
        if (values == null || values.isEmpty()) {
            return 0.0;
        }
        return values.stream().mapToDouble(Number::doubleValue).sum();
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}