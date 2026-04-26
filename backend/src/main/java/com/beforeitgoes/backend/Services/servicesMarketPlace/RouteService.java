package com.beforeitgoes.backend.Services.servicesMarketPlace;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Fetches a real driving route (driver → vendor → client) from the Google Maps
 * Directions API and decodes it into a list of lat/lng waypoints for simulation.
 *
 * Falls back to straight-line interpolation if the API is unavailable.
 */
@Slf4j
@Service
public class RouteService {

    private static final String DIRECTIONS_URL =
        "https://maps.googleapis.com/maps/api/directions/json";

    private static final int    FALLBACK_POINTS  = 25;   // points per straight-line segment
    private static final double ROAD_FACTOR      = 1.35; // straight-line → road distance
    private static final double AVG_SPEED_KMH    = 30.0;

    @Value("${google.maps.api-key:}")
    private String apiKey;

    @Value("${google.maps.enabled:true}")
    private boolean enabled;

    private final RestTemplate restTemplate = new RestTemplate();

    // ── Public result type ────────────────────────────────────────────────────

    /**
     * @param path               Full ordered list of lat/lng points from driver to client.
     * @param vendorIndex        Index in {@code path} corresponding to the vendor stop.
     * @param totalDistanceKm    Total road distance in km.
     * @param totalDurationSeconds Total travel duration in seconds (used for dynamic ETA).
     */
    public record RouteResult(
        List<PolylineDecoder.LatLng> path,
        int vendorIndex,
        double totalDistanceKm,
        long totalDurationSeconds
    ) {}

    // ── Public API ────────────────────────────────────────────────────────────

    public RouteResult fetchRoute(
        double driverLat, double driverLng,
        double vendorLat, double vendorLng,
        double clientLat, double clientLng
    ) {
        if (enabled && apiKey != null && !apiKey.isBlank()) {
            try {
                return callDirectionsApi(driverLat, driverLng, vendorLat, vendorLng, clientLat, clientLng);
            } catch (Exception e) {
                log.warn("Google Maps Directions API failed ({}), using straight-line fallback", e.getMessage());
            }
        }
        return buildFallbackRoute(driverLat, driverLng, vendorLat, vendorLng, clientLat, clientLng);
    }

    // ── Google Maps Directions API ────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private RouteResult callDirectionsApi(
        double driverLat, double driverLng,
        double vendorLat, double vendorLng,
        double clientLat, double clientLng
    ) {
        String url = UriComponentsBuilder.fromHttpUrl(DIRECTIONS_URL)
            .queryParam("origin",      driverLat + "," + driverLng)
            .queryParam("destination", clientLat + "," + clientLng)
            .queryParam("waypoints",   vendorLat + "," + vendorLng)
            .queryParam("key",         apiKey)
            .build(false)
            .toUriString();

        Map<String, Object> response = restTemplate.getForObject(url, Map.class);

        if (response == null || !"OK".equals(response.get("status"))) {
            String status = response != null ? String.valueOf(response.get("status")) : "null";
            throw new IllegalStateException("Directions API status: " + status);
        }

        List<Map<String, Object>> routes = (List<Map<String, Object>>) response.get("routes");
        if (routes == null || routes.isEmpty()) {
            throw new IllegalStateException("Directions API returned no routes");
        }

        Map<String, Object> route = routes.get(0);
        List<Map<String, Object>> legs = (List<Map<String, Object>>) route.get("legs");
        if (legs == null || legs.size() < 2) {
            throw new IllegalStateException(
                "Expected 2 legs (driver→vendor, vendor→client), got: " +
                (legs == null ? 0 : legs.size()));
        }

        List<PolylineDecoder.LatLng> fullPath = new ArrayList<>();
        int vendorIndex = -1;
        double totalDistM = 0;
        long   totalDurS  = 0;

        for (int legIdx = 0; legIdx < legs.size(); legIdx++) {
            Map<String, Object> leg = legs.get(legIdx);

            totalDistM += ((Number) ((Map<String, Object>) leg.get("distance")).get("value")).doubleValue();
            totalDurS  += ((Number) ((Map<String, Object>) leg.get("duration")).get("value")).longValue();

            List<Map<String, Object>> steps = (List<Map<String, Object>>) leg.get("steps");
            for (Map<String, Object> step : steps) {
                Map<String, Object> polylineMap = (Map<String, Object>) step.get("polyline");
                String encoded = (String) polylineMap.get("points");
                List<PolylineDecoder.LatLng> stepPoints = PolylineDecoder.decode(encoded);

                // Skip first point of each step after the first to avoid duplicates
                int start = fullPath.isEmpty() ? 0 : 1;
                if (start < stepPoints.size()) {
                    fullPath.addAll(stepPoints.subList(start, stepPoints.size()));
                }
            }

            // Mark where the vendor is at the end of leg[0]
            if (legIdx == 0) {
                vendorIndex = fullPath.size() - 1;
            }
        }

        if (fullPath.isEmpty()) {
            throw new IllegalStateException("Decoded path is empty");
        }

        double distanceKm = Math.round((totalDistM / 1000.0) * 100.0) / 100.0;
        log.info("Route fetched via Google Maps: {} points | vendorIndex={} | {}km | {}s",
            fullPath.size(), vendorIndex, distanceKm, totalDurS);

        return new RouteResult(fullPath, vendorIndex, distanceKm, totalDurS);
    }

    // ── Straight-line fallback ────────────────────────────────────────────────

    private RouteResult buildFallbackRoute(
        double driverLat, double driverLng,
        double vendorLat, double vendorLng,
        double clientLat, double clientLng
    ) {
        List<PolylineDecoder.LatLng> path = new ArrayList<>();

        // Segment 1: driver → vendor (FALLBACK_POINTS + 1 points, inclusive)
        for (int i = 0; i <= FALLBACK_POINTS; i++) {
            double t = (double) i / FALLBACK_POINTS;
            path.add(new PolylineDecoder.LatLng(
                driverLat + t * (vendorLat - driverLat),
                driverLng + t * (vendorLng - driverLng)
            ));
        }
        int vendorIndex = path.size() - 1;

        // Segment 2: vendor → client (skip first = vendor, already in path)
        for (int i = 1; i <= FALLBACK_POINTS; i++) {
            double t = (double) i / FALLBACK_POINTS;
            path.add(new PolylineDecoder.LatLng(
                vendorLat + t * (clientLat - vendorLat),
                vendorLng + t * (clientLng - vendorLng)
            ));
        }

        double dist1 = haversine(driverLat, driverLng, vendorLat, vendorLng) * ROAD_FACTOR;
        double dist2 = haversine(vendorLat, vendorLng, clientLat, clientLng) * ROAD_FACTOR;
        double totalKm = Math.round((dist1 + dist2) * 100.0) / 100.0;
        long   durationS = Math.round((totalKm / AVG_SPEED_KMH) * 3600);

        log.info("Fallback straight-line route: {} points | vendorIndex={} | {}km | {}s",
            path.size(), vendorIndex, totalKm, durationS);

        return new RouteResult(path, vendorIndex, totalKm, durationS);
    }

    // ── Haversine ─────────────────────────────────────────────────────────────

    private static double haversine(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                 + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                 * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 6371.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
