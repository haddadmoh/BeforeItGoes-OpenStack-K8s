package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliveryService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryAnalyticsDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryFailRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryRatingRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DriverStatusRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.SimulationLocationDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.TrackingResponseDTO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/deliveries")
@RequiredArgsConstructor
public class DeliveryController {

    private final DeliveryService deliveryService;

    /**
     * POST /deliveries/{reservationId}/assign
     * Assigns the best-scored available driver to the reservation.
     * Restricted to VENDOR and ADMIN roles (see SecurityConfig).
     */
    @PostMapping("/{reservationId}/assign")
    public ResponseEntity<DeliveryResponseDTO> assignerAutomatiquement(
            @PathVariable Long reservationId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(deliveryService.assignerAutomatiquement(reservationId));
    }

    /**
     * GET /deliveries/{id}
     * Retrieves a delivery by its ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<DeliveryResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.getById(id));
    }

    /**
     * GET /deliveries/reservation/{reservationId}
     * Retrieves the delivery linked to a reservation.
     */
    @GetMapping("/reservation/{reservationId}")
    public ResponseEntity<DeliveryResponseDTO> getByReservation(
            @PathVariable Long reservationId) {
        return ResponseEntity.ok(deliveryService.getByReservation(reservationId));
    }

    /**
     * GET /deliveries/{id}/tracking
     * Returns a full tracking snapshot: position, progress %, ETA, fee, zone.
     */
    @GetMapping("/{id}/tracking")
    public ResponseEntity<TrackingResponseDTO> getTracking(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.getTracking(id));
    }

    /**
     * PUT /deliveries/delivery-men/{deliveryManId}/position
     * Legacy aliases remain available on /deliveries/livreur/{livreurId}/position.
     * Updates a delivery-man GPS position and broadcasts to all connected clients.
     */
    @PutMapping({"/delivery-men/{deliveryManId}/position", "/livreur/{livreurId}/position"})
    public ResponseEntity<Void> mettreAJourPosition(
            @PathVariable(name = "deliveryManId", required = false) Long deliveryManId,
            @PathVariable(name = "livreurId", required = false) Long livreurId,
            @RequestParam double lat,
            @RequestParam double lng) {
        Long resolvedDeliveryManId = deliveryManId != null ? deliveryManId : livreurId;
        deliveryService.mettreAJourPosition(resolvedDeliveryManId, lat, lng);
        return ResponseEntity.noContent().build();
    }

    /**
     * POST /deliveries/{id}/fail
     * Marks a delivery as FAILED with a reason, and optionally auto-reassigns.
     * Body: { "reason": "CUSTOMER_ABSENT", "autoReassign": true }
     */
    @PostMapping("/{id}/fail")
    public ResponseEntity<DeliveryResponseDTO> failDelivery(
            @PathVariable Long id,
            @Valid @RequestBody DeliveryFailRequestDTO request) {
        return ResponseEntity.ok(
                deliveryService.failDelivery(id, request.getReason(), request.isAutoReassign()));
    }

    /**
     * POST /deliveries/{id}/cancel
     * Cancels a delivery that has not yet been picked up.
     */
    @PostMapping("/{id}/cancel")
    public ResponseEntity<DeliveryResponseDTO> cancelDelivery(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.cancelDelivery(id));
    }

    /**
     * POST /deliveries/{id}/rate
     * Submits a 1–5 star rating from the client after delivery.
     * Body: { "score": 5, "comment": "Fast and professional!" }
     */
    @PostMapping("/{id}/rate")
    public ResponseEntity<DeliveryResponseDTO> rateDelivery(
            @PathVariable Long id,
            @Valid @RequestBody DeliveryRatingRequestDTO request) {
        return ResponseEntity.ok(
                deliveryService.rateDelivery(id, request.getScore(), request.getComment()));
    }

    /**
     * PUT /deliveries/delivery-men/{deliveryManId}/status
     * Legacy aliases remain available on /deliveries/driver/{driverId}/status.
     * Simulation delivery-man entity transitions to a new online/offline state.
     * No authenticated delivery-man role is required; the DeliveryMan is a separate entity.
     * Optionally updates GPS position at the same time.
     * Body: { "status": "AVAILABLE", "latitude": 36.8, "longitude": 10.18 }
     */
    @PutMapping({"/delivery-men/{deliveryManId}/status", "/driver/{driverId}/status"})
    public ResponseEntity<Void> updateDriverStatus(
            @PathVariable(name = "deliveryManId", required = false) Long deliveryManId,
            @PathVariable(name = "driverId", required = false) Long driverId,
            @Valid @RequestBody DriverStatusRequestDTO request) {
        Long resolvedDeliveryManId = deliveryManId != null ? deliveryManId : driverId;
        deliveryService.updateDriverStatus(
                resolvedDeliveryManId, request.getStatus(), request.getLatitude(), request.getLongitude());
        return ResponseEntity.noContent().build();
    }

    /**
     * POST /deliveries/{id}/simulate/start
     * Manually starts (or restarts) the smooth route simulation for a delivery.
     * Fetches a real route from Google Maps and begins step-by-step driver movement.
     */
    @PostMapping("/{id}/simulate/start")
    public ResponseEntity<DeliveryResponseDTO> startSimulation(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.startSimulation(id));
    }

    /**
     * GET /deliveries/{id}/simulate/location
     * Returns the current driver GPS position from the live simulation state.
     * Includes progress %, ETA, step index, and simulationActive flag.
     */
    @GetMapping("/{id}/simulate/location")
    public ResponseEntity<SimulationLocationDTO> getSimulationLocation(@PathVariable Long id) {
        return ResponseEntity.ok(deliveryService.getSimulationLocation(id));
    }

    /**
     * GET /deliveries/analytics
     * Platform-wide delivery analytics: totals, success rate, driver leaderboard.
     * Restricted to ADMIN role (see SecurityConfig).
     */
    @GetMapping("/analytics")
    public ResponseEntity<DeliveryAnalyticsDTO> getDeliveryAnalytics() {
        return ResponseEntity.ok(deliveryService.getDeliveryAnalytics());
    }
}
