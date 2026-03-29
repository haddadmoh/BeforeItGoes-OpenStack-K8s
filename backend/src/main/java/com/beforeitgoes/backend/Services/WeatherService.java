package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.weather.CurrentUserWeatherDto;
import com.beforeitgoes.backend.dto.weather.PickupSuggestionDto;
import com.beforeitgoes.backend.dto.weather.VendorWeatherDto;
import com.beforeitgoes.backend.dto.weather.WeatherSummaryDto;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriUtils;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class WeatherService {

    private static final Logger logger = LoggerFactory.getLogger(WeatherService.class);

    private final UserRepository userRepository;
    private final UserAccountService userAccountService;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String weatherUrl;
    private final String apiKey;

    public WeatherService(
            UserRepository userRepository,
            UserAccountService userAccountService,
            RestTemplateBuilder restTemplateBuilder,
            ObjectMapper objectMapper,
            @Value("${weather.open-weather.weather-url:https://api.openweathermap.org/data/2.5/weather}") String weatherUrl,
            @Value("${weather.open-weather.api-key:b1fd6e14799699504191b6bdbcadfc35}") String apiKey
    ) {
        this.userRepository = userRepository;
        this.userAccountService = userAccountService;
        this.restTemplate = restTemplateBuilder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(5))
                .build();
        this.objectMapper = objectMapper;
        this.weatherUrl = weatherUrl;
        this.apiKey = apiKey;
    }

    public List<VendorWeatherDto> getVendorWeatherSummaries() {
        return userRepository.findAllByRoleAndStatusOrderByUpdatedAtDescFullNameAsc(Role.VENDOR, Status.ACTIVE).stream()
                .map(this::buildVendorWeather)
                .toList();
    }

    public VendorWeatherDto getVendorWeather(Long vendorId) {
        User vendor = userAccountService.getRequiredById(vendorId);
        if (vendor.getRole() != Role.VENDOR || vendor.getStatus() != Status.ACTIVE) {
            throw new IllegalArgumentException("Vendor not available.");
        }
        return buildVendorWeather(vendor);
    }

    public PickupSuggestionDto getPickupSuggestion(Long vendorId) {
        WeatherSummaryDto weather = getVendorWeather(vendorId).weather();
        return new PickupSuggestionDto(
                weather.bestPickupTime(),
                null,
                weather.conditionLabel(),
                weather.favorable() ? "#2e9e5a" : "#d64545",
                weather.favorable(),
                isAvailable(weather)
        );
    }

    public CurrentUserWeatherDto getCurrentUserWeather(String email) {
        User user = userAccountService.getRequiredByEmail(email);
        WeatherSummaryDto weather = fetchWeatherForUser(user);
        return new CurrentUserWeatherDto(user.getId(), weather.city(), weather);
    }

    public WeatherSummaryDto fetchWeatherForUser(User user) {
        String city = resolveCity(user);
        return fetchWeatherForCity(city);
    }

    public WeatherSummaryDto fetchWeatherForCity(String rawCity) {
        String city = normalizeCity(rawCity);
        if (city == null) {
            logger.error("Weather lookup skipped because no valid city could be resolved from value={}", rawCity);
            return fallbackWeather(rawCity);
        }

        String url = weatherUrl
                + "?q=" + UriUtils.encode(city, StandardCharsets.UTF_8)
                + "&appid=" + UriUtils.encode(apiKey, StandardCharsets.UTF_8)
                + "&units=metric";

        logger.info("Weather city used={}", city);
        logger.info("OpenWeather URL={}", url);

        try {
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            String body = response.getBody();
            System.out.println("Weather API response: " + body);

            if (!response.getStatusCode().is2xxSuccessful() || body == null || body.isBlank()) {
                logger.error("OpenWeather returned an empty or non-success response for city={}", city);
                return fallbackWeather(city);
            }

            Map<String, Object> root = objectMapper.readValue(body, new TypeReference<>() {
            });
            Map<String, Object> main = getMap(root, "main");
            Map<String, Object> wind = getMap(root, "wind");
            List<Map<String, Object>> weatherList = getListOfMaps(root, "weather");

            Double temperature = getDouble(main, "temp");
            Double windSpeed = getDouble(wind, "speed");
            String conditionLabel = weatherList == null || weatherList.isEmpty()
                    ? null
                    : getString(weatherList.get(0), "main");

            if (temperature == null || windSpeed == null || conditionLabel == null || conditionLabel.isBlank()) {
                logger.error(
                        "OpenWeather parsing produced null values for city={}. temp={}, windSpeed={}, condition={}",
                        city,
                        temperature,
                        windSpeed,
                        conditionLabel
                );
                return fallbackWeather(city);
            }

            boolean favorable = temperature > 5 && windSpeed < 10;
            return new WeatherSummaryDto(
                    city,
                    round(temperature),
                    round(windSpeed),
                    conditionLabel.trim(),
                    favorable,
                    resolveBestPickupTime(temperature, windSpeed)
            );
        } catch (RestClientException exception) {
            logger.error("OpenWeather request failed for city={}: {}", city, exception.getMessage(), exception);
            return fallbackWeather(city);
        } catch (Exception exception) {
            logger.error("Weather parsing failed for city={}: {}", city, exception.getMessage(), exception);
            return fallbackWeather(city);
        }
    }

    private VendorWeatherDto buildVendorWeather(User vendor) {
        WeatherSummaryDto weather = fetchWeatherForUser(vendor);
        return new VendorWeatherDto(
                vendor.getId(),
                vendor.getFullName(),
                weather,
                new PickupSuggestionDto(
                        weather.bestPickupTime(),
                        null,
                        weather.conditionLabel(),
                        weather.favorable() ? "#2e9e5a" : "#d64545",
                        weather.favorable(),
                        isAvailable(weather)
                )
        );
    }

    private String resolveCity(User user) {
        String directCity = normalizeCity(user.getCity());
        if (directCity != null) {
            return directCity;
        }
        return extractCityFromAddress(user.getAddress());
    }

    private String extractCityFromAddress(String address) {
        if (address == null || address.isBlank()) {
            return null;
        }

        String normalized = address.trim()
                .replaceAll("\\s+", " ")
                .replaceAll("\\s*,\\s*", ",")
                .replaceAll(",{2,}", ",");

        String[] parts = normalized.split(",");
        for (String part : parts) {
            String candidate = normalizeCity(part);
            if (candidate != null) {
                return candidate;
            }
        }

        return null;
    }

    private String normalizeCity(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        String normalized = value.trim()
                .replaceAll("\\s+", " ")
                .replaceAll("\\s*,\\s*", ",")
                .replaceAll(",{2,}", ",")
                .trim();

        if (normalized.isBlank()) {
            return null;
        }

        if (normalized.contains(",")) {
            String[] parts = normalized.split(",");
            for (String part : parts) {
                String candidate = normalizeCity(part);
                if (candidate != null) {
                    return candidate;
                }
            }
            return null;
        }

        String withoutDigits = normalized.replaceAll("\\d", "").trim().replaceAll("\\s+", " ");
        if (withoutDigits.isBlank()) {
            return null;
        }

        if (withoutDigits.toLowerCase(Locale.ROOT).startsWith("rue ")
                || withoutDigits.toLowerCase(Locale.ROOT).startsWith("avenue ")
                || withoutDigits.toLowerCase(Locale.ROOT).startsWith("av ")
                || withoutDigits.toLowerCase(Locale.ROOT).startsWith("route ")) {
            return null;
        }

        return withoutDigits;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> getMap(Map<String, Object> source, String key) {
        Object value = source.get(key);
        return value instanceof Map<?, ?> ? (Map<String, Object>) value : null;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> getListOfMaps(Map<String, Object> source, String key) {
        Object value = source.get(key);
        return value instanceof List<?> ? (List<Map<String, Object>>) value : null;
    }

    private Double getDouble(Map<String, Object> source, String key) {
        if (source == null) {
            return null;
        }
        Object value = source.get(key);
        return value instanceof Number number ? number.doubleValue() : null;
    }

    private String getString(Map<String, Object> source, String key) {
        if (source == null) {
            return null;
        }
        Object value = source.get(key);
        return value == null ? null : String.valueOf(value).trim();
    }

    private String resolveBestPickupTime(Double temperature, Double windSpeed) {
        if (windSpeed != null && windSpeed > 15) {
            return "Avoid pickup";
        }
        if (temperature != null && temperature < 5) {
            return "Late morning";
        }
        return "Morning (09:00 - 11:00)";
    }

    private Double round(Double value) {
        if (value == null || Double.isNaN(value) || Double.isInfinite(value)) {
            return null;
        }
        return Math.round(value * 10.0) / 10.0;
    }

    private boolean isAvailable(WeatherSummaryDto weather) {
        return weather != null
                && weather.temperature() != null
                && weather.windSpeed() != null
                && weather.conditionLabel() != null
                && !"Weather unavailable".equalsIgnoreCase(weather.conditionLabel());
    }

    private WeatherSummaryDto fallbackWeather(String city) {
        return new WeatherSummaryDto(
                city == null || city.isBlank() ? "Unknown city" : city.trim(),
                null,
                null,
                "Weather unavailable",
                false,
                "Unavailable"
        );
    }
}
