package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryMan;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryManStatus;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.FailedReason;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryAnalyticsDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.SimulationLocationDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.TrackingResponseDTO;

import java.util.Optional;

public interface DeliveryService {

    // ── Assignment ────────────────────────────────────────────────────────────

    /** Selects the best eligible driver using multi-factor scoring. */
    Optional<DeliveryMan> selectBestDriver(double lat, double lng, Long... excludeDriverIds);

    /** Auto-assigns the best driver to the given reservation. */
    DeliveryResponseDTO assignerAutomatiquement(Long reservationId);

    // ── Position + tracking ───────────────────────────────────────────────────

    /** Updates a driver's GPS position and broadcasts via WebSocket. */
    void mettreAJourPosition(Long livreurId, double lat, double lng);

    /** Gets the delivery for a reservation. */
    DeliveryResponseDTO getByReservation(Long reservationId);

    /** Gets a delivery by its own ID. */
    DeliveryResponseDTO getById(Long deliveryId);

    /** Returns full tracking snapshot with progress, ETA, and remaining distance. */
    TrackingResponseDTO getTracking(Long deliveryId);

    // ── Failure + cancellation ────────────────────────────────────────────────

    /** Marks a delivery as FAILED and optionally auto-reassigns to a new driver. */
    DeliveryResponseDTO failDelivery(Long deliveryId, FailedReason reason, boolean autoReassign);

    /** Cancels a delivery that has not yet been picked up. */
    DeliveryResponseDTO cancelDelivery(Long deliveryId);

    // ── Rating ────────────────────────────────────────────────────────────────

    /** Stores a client rating (1–5) for a completed delivery. */
    DeliveryResponseDTO rateDelivery(Long deliveryId, int score, String comment);

    // ── Driver availability ───────────────────────────────────────────────────

    /** Driver transitions to a new online/offline state. */
    void updateDriverStatus(Long driverId, DeliveryManStatus newStatus,
                            Double latitude, Double longitude);

    // ── Simulation ────────────────────────────────────────────────────────────

    /** Starts (or restarts) the smooth route simulation for a delivery. */
    DeliveryResponseDTO startSimulation(Long deliveryId);

    /** Returns the current driver GPS position from the live simulation state. */
    SimulationLocationDTO getSimulationLocation(Long deliveryId);

    // ── Analytics ─────────────────────────────────────────────────────────────

    /** Platform-wide delivery analytics (admin only). */
    DeliveryAnalyticsDTO getDeliveryAnalytics();
}
