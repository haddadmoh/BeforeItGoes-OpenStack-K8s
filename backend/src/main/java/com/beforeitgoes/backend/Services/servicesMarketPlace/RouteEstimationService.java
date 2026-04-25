package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.impl.DeliveryServiceImpl;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

/**
 * Estimates route distance (km) and travel duration (seconds) between two points.
 *
 * Primary:  OSRM public API (free, no key needed)
 * Fallback: Haversine straight-line × 1.35 road-factor
 *
 * The fallback activates automatically when OSRM is unreachable or disabled.
 */
@Slf4j
@Service
public class RouteEstimationService {

    private static final double ROAD_FACTOR    = 1.35;  // straight-line → road distance multiplier
    private static final double AVG_SPEED_KMH  = 30.0;  // urban fallback speed

    @Value("${delivery.osrm.enabled:true}")
    private boolean osrmEnabled;

    @Value("${delivery.osrm.base-url:http://router.project-osrm.org}")
    private String osrmBaseUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    public record RouteEstimate(double distanceKm, long durationSeconds) {
        public long etaMinutes(int prepMinutes) {
            return Math.round(durationSeconds / 60.0) + prepMinutes;
        }
    }

    /**
     * Estimate route from (fromLat, fromLng) → (toLat, toLng).
     * Returns road distance + travel duration; falls back to Haversine if OSRM fails.
     */
    public RouteEstimate estimate(double fromLat, double fromLng,
                                  double toLat,   double toLng) {
        if (osrmEnabled) {
            try {
                return callOsrm(fromLat, fromLng, toLat, toLng);
            } catch (Exception e) {
                log.warn("OSRM unavailable ({}), using Haversine fallback", e.getMessage());
            }
        }
        return haversineFallback(fromLat, fromLng, toLat, toLng);
    }

    // ── OSRM ─────────────────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private RouteEstimate callOsrm(double fromLat, double fromLng,
                                    double toLat,   double toLng) {
        // OSRM expects (lng,lat) order
        String url = String.format(
            "%s/route/v1/driving/%.6f,%.6f;%.6f,%.6f?overview=false",
            osrmBaseUrl, fromLng, fromLat, toLng, toLat);

        Map<String, Object> response = restTemplate.getForObject(url, Map.class);

        if (response == null || !"Ok".equals(response.get("code"))) {
            throw new IllegalStateException("OSRM returned non-Ok response");
        }

        List<Map<String, Object>> routes = (List<Map<String, Object>>) response.get("routes");
        if (routes == null || routes.isEmpty()) {
            throw new IllegalStateException("OSRM returned no routes");
        }

        Map<String, Object> route = routes.get(0);
        double distanceM = ((Number) route.get("distance")).doubleValue();
        double durationS = ((Number) route.get("duration")).doubleValue();

        double distanceKm = Math.round((distanceM / 1000.0) * 100.0) / 100.0;

        log.debug("OSRM route: {:.2f} km | {:.0f}s", distanceKm, durationS);
        return new RouteEstimate(distanceKm, Math.round(durationS));
    }

    // ── Haversine fallback ────────────────────────────────────────────────────

    private RouteEstimate haversineFallback(double fromLat, double fromLng,
                                             double toLat,   double toLng) {
        double straight   = DeliveryServiceImpl.haversine(fromLat, fromLng, toLat, toLng);
        double roadKm     = Math.round(straight * ROAD_FACTOR * 100.0) / 100.0;
        long   durationS  = Math.round((roadKm / AVG_SPEED_KMH) * 3600);

        log.debug("Haversine fallback: {:.2f} km straight → {:.2f} km road", straight, roadKm);
        return new RouteEstimate(roadKm, durationS);
    }
}
