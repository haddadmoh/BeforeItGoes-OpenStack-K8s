package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Config.OpenMeteoProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Service
public class OpenMeteoClient {

    private static final Logger logger = LoggerFactory.getLogger(OpenMeteoClient.class);

    private final OpenMeteoProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final ConcurrentHashMap<String, CacheEntry<Optional<GeocodedLocation>>> geocodingCache = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, CacheEntry<Optional<ForecastData>>> forecastCache = new ConcurrentHashMap<>();

    public OpenMeteoClient(OpenMeteoProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(properties.getConnectTimeoutMs()))
                .build();
    }

    public Optional<GeocodedLocation> geocode(String address, String city, String postalCode) {
        String query = buildGeocodingQuery(address, city, postalCode);
        if (query.isBlank()) {
            return Optional.empty();
        }

        return readWithCache(geocodingCache, normalizeCacheKey(query), () -> requestGeocoding(query));
    }

    public Optional<ForecastData> getForecast(double latitude, double longitude) {
        String cacheKey = String.format(Locale.ROOT, "%.3f:%.3f", latitude, longitude);
        return readWithCache(forecastCache, cacheKey, () -> requestForecast(latitude, longitude));
    }

    private Optional<GeocodedLocation> requestGeocoding(String query) {
        StringBuilder urlBuilder = new StringBuilder(properties.getGeocodingUrl())
                .append("?name=").append(encode(query))
                .append("&count=1&language=en&format=json");

        if (properties.getCountryCode() != null && !properties.getCountryCode().isBlank()) {
            urlBuilder.append("&countryCode=").append(encode(properties.getCountryCode().trim()));
        }

        Optional<JsonNode> body = sendJsonRequest(urlBuilder.toString(), "geocoding");
        if (body.isEmpty()) {
            return Optional.empty();
        }

        JsonNode results = body.get().path("results");
        if (!results.isArray() || results.isEmpty()) {
            logger.info("Open-Meteo geocoding returned no result for query={}", query);
            return Optional.empty();
        }

        JsonNode first = results.get(0);
        if (!first.hasNonNull("latitude") || !first.hasNonNull("longitude")) {
            logger.warn("Open-Meteo geocoding response missing coordinates for query={}", query);
            return Optional.empty();
        }

        return Optional.of(new GeocodedLocation(
                first.path("name").asText(null),
                first.path("country").asText(null),
                first.path("admin1").asText(null),
                first.path("postcode").asText(null),
                first.path("latitude").asDouble(),
                first.path("longitude").asDouble()
        ));
    }

    private Optional<ForecastData> requestForecast(double latitude, double longitude) {
        String url = properties.getForecastUrl()
                + "?latitude=" + latitude
                + "&longitude=" + longitude
                + "&current=temperature_2m,weather_code,wind_speed_10m,precipitation"
                + "&hourly=temperature_2m,weather_code,wind_speed_10m,precipitation"
                + "&forecast_days=2"
                + "&timezone=auto";

        Optional<JsonNode> body = sendJsonRequest(url, "forecast");
        if (body.isEmpty()) {
            return Optional.empty();
        }

        JsonNode root = body.get();
        JsonNode currentNode = root.path("current");
        if (currentNode.isMissingNode() || currentNode.isNull()) {
            logger.warn("Open-Meteo forecast response missing current weather for lat={} lon={}", latitude, longitude);
            return Optional.empty();
        }

        CurrentWeather current = new CurrentWeather(
                currentNode.path("time").asText(null),
                currentNode.path("temperature_2m").asDouble(Double.NaN),
                currentNode.path("weather_code").isNumber() ? currentNode.path("weather_code").asInt() : null,
                currentNode.path("wind_speed_10m").asDouble(Double.NaN),
                currentNode.path("precipitation").asDouble(Double.NaN)
        );

        JsonNode hourlyNode = root.path("hourly");
        List<HourlyForecast> hourly = new ArrayList<>();
        if (hourlyNode.isObject()) {
            JsonNode times = hourlyNode.path("time");
            JsonNode temperatures = hourlyNode.path("temperature_2m");
            JsonNode weatherCodes = hourlyNode.path("weather_code");
            JsonNode windSpeeds = hourlyNode.path("wind_speed_10m");
            JsonNode precipitations = hourlyNode.path("precipitation");
            int size = times.isArray() ? times.size() : 0;

            for (int index = 0; index < size; index++) {
                String time = times.path(index).asText(null);
                if (time == null) {
                    continue;
                }

                hourly.add(new HourlyForecast(
                        LocalDateTime.parse(time),
                        temperatures.path(index).asDouble(Double.NaN),
                        weatherCodes.path(index).isNumber() ? weatherCodes.path(index).asInt() : null,
                        windSpeeds.path(index).asDouble(Double.NaN),
                        precipitations.path(index).asDouble(Double.NaN)
                ));
            }
        }

        return Optional.of(new ForecastData(
                root.path("timezone").asText("auto"),
                current,
                hourly
        ));
    }

    private Optional<JsonNode> sendJsonRequest(String url, String purpose) {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofMillis(properties.getReadTimeoutMs()))
                .header("Accept", "application/json")
                .GET()
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                logger.warn("Open-Meteo {} request failed with status={}", purpose, response.statusCode());
                return Optional.empty();
            }

            return Optional.of(objectMapper.readTree(response.body()));
        } catch (IOException exception) {
            logger.error("Open-Meteo {} request failed: {}", purpose, exception.getMessage(), exception);
            return Optional.empty();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            logger.error("Open-Meteo {} request interrupted", purpose, exception);
            return Optional.empty();
        }
    }

    private <T> T readWithCache(ConcurrentHashMap<String, CacheEntry<T>> cache, String key, Supplier<T> loader) {
        CacheEntry<T> cached = cache.get(key);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return cached.value();
        }

        T value = loader.get();
        cache.put(key, new CacheEntry<>(value, Instant.now().plus(Duration.ofMinutes(properties.getCacheTtlMinutes()))));
        return value;
    }

    private String buildGeocodingQuery(String address, String city, String postalCode) {
        List<String> parts = new ArrayList<>();
        if (city != null && !city.isBlank()) {
            parts.add(city.trim());
        }
        if (postalCode != null && !postalCode.isBlank()) {
            parts.add(postalCode.trim());
        }
        if (parts.isEmpty() && address != null && !address.isBlank()) {
            parts.add(address.trim());
        }
        if (parts.isEmpty()) {
            return "";
        }
        return String.join(", ", parts);
    }

    private String normalizeCacheKey(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private record CacheEntry<T>(T value, Instant expiresAt) {
    }

    public record GeocodedLocation(
            String name,
            String country,
            String adminRegion,
            String postalCode,
            double latitude,
            double longitude
    ) {
    }

    public record CurrentWeather(
            String time,
            double temperature,
            Integer weatherCode,
            double windSpeed,
            double precipitation
    ) {
    }

    public record HourlyForecast(
            LocalDateTime time,
            double temperature,
            Integer weatherCode,
            double windSpeed,
            double precipitation
    ) {
    }

    public record ForecastData(
            String timezone,
            CurrentWeather current,
            List<HourlyForecast> hourly
    ) {
    }
}
