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
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.text.Normalizer;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class WeatherService {

    private static final Logger logger = LoggerFactory.getLogger(WeatherService.class);
    private static final String DEFAULT_CITY = "Tunis";
    private static final String SOUKRA_FALLBACK_CITY = "Ariana";

    private final UserRepository userRepository;
    private final UserAccountService userAccountService;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String weatherUrl;
    private final String countryCode;
    private final String apiKey;

    public WeatherService(
            UserRepository userRepository,
            UserAccountService userAccountService,
            RestTemplateBuilder restTemplateBuilder,
            ObjectMapper objectMapper,
            @Value("${weather.open-weather.weather-url:https://api.openweathermap.org/data/2.5/weather}") String weatherUrl,
            @Value("${weather.open-weather.country-code:TN}") String countryCode,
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
        this.countryCode = countryCode;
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
        try {
            String primaryCity = normalizeCity(rawCity);
            WeatherSummaryDto weather = fetchWeatherForNormalizedCity(primaryCity);
            if (weather != null) {
                return weather;
            }

            if (!DEFAULT_CITY.equalsIgnoreCase(primaryCity)) {
                logger.warn("Retrying weather lookup with fallback city={} after city={}", DEFAULT_CITY, primaryCity);
                WeatherSummaryDto fallback = fetchWeatherForNormalizedCity(DEFAULT_CITY);
                if (fallback != null) {
                    return fallback;
                }
            }
        } catch (Exception exception) {
            logger.warn("Weather lookup failed for city={}: {}", rawCity, exception.getMessage());
        }

        return fallbackWeather(normalizeCity(rawCity));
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
        String directCity = normalizeCityCandidate(user.getCity());
        if (directCity != null) {
            return directCity;
        }
        String addressCity = extractCityFromAddress(user.getAddress());
        return addressCity != null ? addressCity : DEFAULT_CITY;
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
            String candidate = normalizeCityCandidate(part);
            if (candidate != null) {
                return candidate;
            }
        }

        return null;
    }

    private String normalizeCity(String value) {
        String normalized = normalizeCityCandidate(value);
        return normalized != null ? normalized : DEFAULT_CITY;
    }

    private String normalizeCityCandidate(String value) {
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
                String candidate = normalizeCityCandidate(part);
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

        String ascii = Normalizer.normalize(withoutDigits, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z\\s-]", " ")
                .replaceAll("\\s+", " ")
                .trim();

        ascii = ascii
                .replaceAll("^delegation de\\s+", "")
                .replaceAll("^delegation\\s+", "")
                .replaceAll("^gouvernorat de\\s+", "")
                .replaceAll("^gouvernorat\\s+", "")
                .replaceAll("^ville de\\s+", "")
                .trim();

        if (ascii.isBlank()) {
            return null;
        }

        if (ascii.startsWith("rue ")
                || ascii.startsWith("avenue ")
                || ascii.startsWith("av ")
                || ascii.startsWith("route ")) {
            return null;
        }

        if (ascii.contains("soukra")) {
            return SOUKRA_FALLBACK_CITY;
        }

        if ("la marsa".equals(ascii)) {
            return "La Marsa";
        }
        if ("sidi bousaid".equals(ascii) || "sidi bou said".equals(ascii)) {
            return "Sidi Bou Said";
        }
        if ("el mourouj".equals(ascii) || "mourouj".equals(ascii)) {
            return "El Mourouj";
        }

        return withoutDigits;
    }

    private WeatherSummaryDto fetchWeatherForNormalizedCity(String city) throws Exception {
        String normalizedCity = normalizeCity(city);
        String queryCity = normalizedCity;
        String url = buildWeatherUrl(normalizedCity);

        logger.info("Weather city used={}", normalizedCity);

        try {
            ResponseEntity<String> response = restTemplate.getForEntity(url, String.class);
            return toWeatherSummary(normalizedCity, response);
        } catch (HttpClientErrorException.NotFound exception) {
            logger.warn("OpenWeather city not found for city={}", queryCity);
            return null;
        } catch (HttpClientErrorException exception) {
            HttpStatusCode status = exception.getStatusCode();
            logger.warn(
                    "OpenWeather request failed for city={} with status={}",
                    queryCity,
                    status.value()
            );
            return fallbackWeather(normalizedCity);
        } catch (RestClientException exception) {
            logger.warn("OpenWeather request failed for city={}: {}", queryCity, exception.getMessage());
            return fallbackWeather(normalizedCity);
        }
    }

    private String buildWeatherUrl(String city) {
        String query = city;
        if (countryCode != null && !countryCode.isBlank()) {
            query = query + "," + countryCode.trim();
        }

        return UriComponentsBuilder.fromHttpUrl(weatherUrl)
                .queryParam("q", query)
                .queryParam("appid", apiKey)
                .queryParam("units", "metric")
                .encode(StandardCharsets.UTF_8)
                .toUriString();
    }

    private WeatherSummaryDto toWeatherSummary(String city, ResponseEntity<String> response) throws Exception {
        String body = response.getBody();

        if (!response.getStatusCode().is2xxSuccessful() || body == null || body.isBlank()) {
            logger.warn("OpenWeather returned an empty or non-success response for city={}", city);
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
            logger.warn(
                    "OpenWeather parsing produced incomplete values for city={}. temp={}, windSpeed={}, condition={}",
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
                city == null || city.isBlank() ? DEFAULT_CITY : city.trim(),
                null,
                null,
                "Weather unavailable",
                false,
                "Unavailable"
        );
    }
}
