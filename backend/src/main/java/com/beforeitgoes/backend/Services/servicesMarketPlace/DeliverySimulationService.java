package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryManRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.LivreurPositionDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.SimulationLocationDTO;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Moves the driver step-by-step along a real Google Maps route.
 *
 * Status flow:
 *   ASSIGNED → ON_THE_WAY_TO_VENDOR → ARRIVED_AT_VENDOR
 *            → PICKED_UP → ON_THE_WAY_TO_CLIENT → DELIVERED
 *
 * ETA = (remainingPoints / totalPoints) × totalDurationSeconds
 * Geofencing is index-based: vendorIndex marks the pickup stop.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DeliverySimulationService {

    @Value("${delivery.simulation.step-delay-ms:2000}")
    private long stepDelayMs;

    @Value("${delivery.simulation.initial-delay-ms:1500}")
    private long initialDelayMs;

    private final DeliveryManRepository  deliveryManRepository;
    private final DeliveryRepository     deliveryRepository;
    private final SimpMessagingTemplate  messagingTemplate;
    private final RouteService           routeService;

    private final ScheduledExecutorService scheduler =
        Executors.newScheduledThreadPool(Runtime.getRuntime().availableProcessors());

    private final Map<Long, SimState> activeSimulations = new ConcurrentHashMap<>();

    // ── Simulation state ──────────────────────────────────────────────────────

    private static class SimState {
        final List<PolylineDecoder.LatLng> path;
        final int                          vendorIndex;
        final long                         totalDurationSeconds;
        final AtomicInteger                currentIndex = new AtomicInteger(0);
        volatile ScheduledFuture<?>        future;

        SimState(List<PolylineDecoder.LatLng> path, int vendorIndex, long totalDurationSeconds) {
            this.path                = path;
            this.vendorIndex         = vendorIndex;
            this.totalDurationSeconds = totalDurationSeconds;
        }
    }

    // ── Public API ────────────────────────────────────────────────────────────

    /**
     * Starts a path-based simulation for the given delivery.
     * Fetches a real route from Google Maps (driver → vendor → client).
     */
    public void simulerMouvement(Long deliveryId, Long livreurId,
                                  double vendorLat, double vendorLng,
                                  double clientLat, double clientLng) {
        if (activeSimulations.containsKey(deliveryId)) {
            log.warn("Simulation already running for delivery #{} — skipped", deliveryId);
            return;
        }

        Optional<DeliveryMan> driverOpt = deliveryManRepository.findById(livreurId);
        if (driverOpt.isEmpty() || driverOpt.get().getLatitude() == null) {
            log.error("Driver #{} not found or has no GPS — simulation aborted", livreurId);
            return;
        }
        DeliveryMan driver = driverOpt.get();

        RouteService.RouteResult route = routeService.fetchRoute(
            driver.getLatitude(), driver.getLongitude(),
            vendorLat, vendorLng,
            clientLat, clientLng
        );

        SimState state = new SimState(route.path(), route.vendorIndex(), route.totalDurationSeconds());

        log.info("Simulation started: delivery #{} | {} points | vendorIndex={} | {}km | {}s",
            deliveryId, route.path().size(), route.vendorIndex(),
            route.totalDistanceKm(), route.totalDurationSeconds());

        scheduleStep(deliveryId, livreurId, state, initialDelayMs);
    }

    /**
     * Returns the current driver position from the live simulation state.
     * Returns a DTO with simulationActive=false if no simulation is running for this delivery.
     */
    public SimulationLocationDTO getSimulationSnapshot(Long deliveryId) {
        SimState state = activeSimulations.get(deliveryId);
        if (state == null) {
            return SimulationLocationDTO.builder()
                    .deliveryId(deliveryId)
                    .simulationActive(false)
                    .build();
        }

        int idx   = state.currentIndex.get();
        int total = state.path.size();
        int safeIdx = Math.min(idx, total - 1);

        PolylineDecoder.LatLng pos = state.path.get(safeIdx);

        int  progress  = (total > 1) ? (int) Math.min(100, Math.round((double) safeIdx / (total - 1) * 100)) : 100;
        int  remaining = total - 1 - safeIdx;
        long etaMins   = (total > 1)
            ? Math.round(((double) remaining / (total - 1)) * state.totalDurationSeconds / 60.0)
            : 0L;

        return SimulationLocationDTO.builder()
                .deliveryId(deliveryId)
                .latitude(pos.lat())
                .longitude(pos.lng())
                .currentStep(safeIdx)
                .totalSteps(total)
                .progressPercent(progress)
                .etaMinutes(etaMins)
                .simulationActive(true)
                .build();
    }

    /** Stops a running simulation immediately (called on cancel/fail). */
    public void stopSimulation(Long deliveryId) {
        SimState state = activeSimulations.remove(deliveryId);
        if (state != null && state.future != null) {
            state.future.cancel(false);
            log.info("Simulation stopped for delivery #{}", deliveryId);
        }
    }

    // ── Scheduling ────────────────────────────────────────────────────────────

    private void scheduleStep(Long deliveryId, Long livreurId, SimState state, long delayMs) {
        ScheduledFuture<?> future = scheduler.schedule(() -> {
            if (!activeSimulations.containsKey(deliveryId)) return;

            boolean done = runStep(deliveryId, livreurId, state);
            if (done) {
                activeSimulations.remove(deliveryId);
            } else {
                scheduleStep(deliveryId, livreurId, state, stepDelayMs);
            }
        }, delayMs, TimeUnit.MILLISECONDS);

        state.future = future;
        activeSimulations.put(deliveryId, state);
    }

    // ── Step execution ────────────────────────────────────────────────────────

    private boolean runStep(Long deliveryId, Long livreurId, SimState state) {
        try {
            Optional<Delivery> deliveryOpt = deliveryRepository.findById(deliveryId);
            if (deliveryOpt.isEmpty()) {
                log.warn("Delivery #{} not found — simulation stopped", deliveryId);
                return true;
            }

            Delivery delivery = deliveryOpt.get();
            DeliveryStatus status = delivery.getStatus();

            if (isTerminal(status)) {
                log.info("Delivery #{} is terminal ({}) — simulation stopped", deliveryId, status);
                return true;
            }

            Optional<DeliveryMan> driverOpt = deliveryManRepository.findById(livreurId);
            if (driverOpt.isEmpty()) {
                log.warn("DeliveryMan #{} not found — simulation stopped", livreurId);
                return true;
            }
            DeliveryMan driver = driverOpt.get();

            int idx   = state.currentIndex.get();
            int total = state.path.size();

            if (idx >= total) return true;

            // Move driver to this path point
            PolylineDecoder.LatLng pos = state.path.get(idx);
            driver.setLatitude(pos.lat());
            driver.setLongitude(pos.lng());

            // ── Status transitions ────────────────────────────────────────────
            DeliveryStatus next = status;

            if (idx == 0 && (status == DeliveryStatus.ASSIGNED || status == DeliveryStatus.PENDING)) {
                next = DeliveryStatus.ON_THE_WAY_TO_VENDOR;
                delivery.setAcceptedAt(LocalDateTime.now());
                driver.setOnlineStatus(DeliveryManStatus.ON_DELIVERY);
                driver.setAvailable(false);

            } else if (status == DeliveryStatus.ON_THE_WAY_TO_VENDOR && idx >= state.vendorIndex) {
                next = DeliveryStatus.ARRIVED_AT_VENDOR;
                delivery.setArrivedAt(LocalDateTime.now());

            } else if (status == DeliveryStatus.ARRIVED_AT_VENDOR) {
                next = DeliveryStatus.PICKED_UP;
                delivery.setPickedUpAt(LocalDateTime.now());

            } else if (status == DeliveryStatus.PICKED_UP) {
                next = DeliveryStatus.ON_THE_WAY_TO_CLIENT;
            }

            // ── Final arrival at client (highest priority) ────────────────────
            boolean done = false;
            if (idx >= total - 1) {
                next = DeliveryStatus.DELIVERED;
                delivery.setActualDeliveryTime(LocalDateTime.now());

                if (delivery.getAcceptedAt() != null) {
                    long mins = ChronoUnit.MINUTES.between(delivery.getAcceptedAt(), LocalDateTime.now());
                    long prev = driver.getCumulativeDeliveryMinutes() != null
                                ? driver.getCumulativeDeliveryMinutes() : 0L;
                    driver.setCumulativeDeliveryMinutes(prev + mins);
                }
                driver.setTotalDeliveries(
                    driver.getTotalDeliveries() != null ? driver.getTotalDeliveries() + 1 : 1);
                driver.setOnlineStatus(DeliveryManStatus.AVAILABLE);
                driver.setAvailable(true);
                done = true;
            }

            // ── Persist ───────────────────────────────────────────────────────
            deliveryManRepository.save(driver);

            if (next != status) {
                delivery.setStatus(next);
                try {
                    deliveryRepository.save(delivery);
                    log.info("Delivery #{} → {} (step {}/{})", deliveryId, next, idx, total - 1);
                } catch (Exception saveEx) {
                    log.warn("Delivery #{} status save failed ({}), continuing simulation",
                             deliveryId, saveEx.getMessage());
                }
            }

            // ── ETA & progress ────────────────────────────────────────────────
            int  remaining = total - 1 - idx;
            long etaMins   = (total > 1)
                ? Math.round(((double) remaining / (total - 1)) * state.totalDurationSeconds / 60.0)
                : 0L;
            int  progress  = (total > 1)
                ? (int) Math.min(100, Math.round((double) idx / (total - 1) * 100))
                : 100;

            // Approximate remaining km (straight-line from current to path end)
            double remainingKm = 0.0;
            if (idx < total - 1) {
                PolylineDecoder.LatLng end = state.path.get(total - 1);
                remainingKm = haversine(pos.lat(), pos.lng(), end.lat(), end.lng());
            }

            broadcast(deliveryId, livreurId, pos.lat(), pos.lng(), next, remainingKm, etaMins, progress);
            log.debug("Delivery #{} step {}/{}: [{:.5f},{:.5f}] ETA={}min progress={}%",
                deliveryId, idx, total - 1, pos.lat(), pos.lng(), etaMins, progress);

            state.currentIndex.incrementAndGet();
            return done;

        } catch (Exception e) {
            log.error("Simulation step error for delivery #{}: {}", deliveryId, e.getMessage(), e);
            return true;
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private boolean isTerminal(DeliveryStatus status) {
        return status == DeliveryStatus.DELIVERED
            || status == DeliveryStatus.FAILED
            || status == DeliveryStatus.CANCELLED;
    }

    private void broadcast(Long deliveryId, Long livreurId,
                            double lat, double lng, DeliveryStatus status,
                            double remainingKm, long etaMins, int progress) {
        LivreurPositionDTO payload = LivreurPositionDTO.builder()
            .livreurId(livreurId)
            .deliveryId(deliveryId)
            .latitude(lat)
            .longitude(lng)
            .timestamp(LocalDateTime.now())
            .deliveryStatus(status)
            .remainingDistanceKm(Math.round(remainingKm * 1000.0) / 1000.0)
            .etaMinutes(etaMins)
            .progressPercent(progress)
            .build();

        messagingTemplate.convertAndSend("/topic/tracking/" + deliveryId, payload);
    }

    private static double haversine(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                 + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                 * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 6371.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    // ── Lifecycle ─────────────────────────────────────────────────────────────

    @PreDestroy
    public void shutdown() {
        log.info("Shutting down simulation service ({} active)", activeSimulations.size());
        activeSimulations.values().forEach(s -> {
            if (s.future != null) s.future.cancel(false);
        });
        activeSimulations.clear();
        scheduler.shutdown();
        try {
            if (!scheduler.awaitTermination(5, TimeUnit.SECONDS)) scheduler.shutdownNow();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            scheduler.shutdownNow();
        }
    }
}
