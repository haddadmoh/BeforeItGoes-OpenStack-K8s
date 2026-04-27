package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.*;
import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliveryService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliverySimulationService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.RouteEstimationService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class DeliveryServiceImpl implements DeliveryService {

    // ── Physics / business constants ──────────────────────────────────────────

    private static final double EARTH_RADIUS_KM   = 6_371.0;
    private static final double AVERAGE_SPEED_KMH = 30.0;

    // Fallback centre (Tunis)
    private static final double DEFAULT_LAT = 36.8190;
    private static final double DEFAULT_LNG = 10.1658;

    // Scoring weights (must sum to 1.0)
    private static final double W_DISTANCE = 0.45;
    private static final double W_WORKLOAD = 0.25;
    private static final double W_RATING   = 0.20;
    private static final double W_ZONE     = 0.10;

    // Peak hours → 1.30× surcharge
    private static final double PEAK_MULTIPLIER = 1.30;

    @Value("${delivery.sla.default-max-minutes:60}")
    private int defaultSlaMinutes;

    // ── Dependencies ──────────────────────────────────────────────────────────

    private final DeliveryRepository      deliveryRepository;
    private final DeliveryManRepository   deliveryManRepository;
    private final DeliveryZoneRepository  deliveryZoneRepository;
    private final ReservationRepository   reservationRepository;
    private final SimpMessagingTemplate   messagingTemplate;
    private final DeliverySimulationService simulationService;
    private final NotificationService     notificationService;
    private final RouteEstimationService  routeEstimationService;

    // ── Haversine ─────────────────────────────────────────────────────────────

    public static double haversine(double lat1, double lng1,
                                   double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                 + Math.cos(Math.toRadians(lat1))
                 * Math.cos(Math.toRadians(lat2))
                 * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    // ── selectBestDriver ─────────────────────────────────────────────────────

    @Override
    public Optional<DeliveryMan> selectBestDriver(double lat, double lng,
                                                   Long... excludeDriverIds) {
        // Use eligibleDrivers (AVAILABLE + GPS) instead of old available=true only
        List<DeliveryMan> candidates = deliveryManRepository.findEligibleDrivers();
        Set<Long> excluded = new HashSet<>(Arrays.asList(excludeDriverIds));
        candidates.removeIf(d -> excluded.contains(d.getId()));

        if (candidates.isEmpty()) {
            log.warn("No eligible drivers (excluded: {})", excluded);
            return Optional.empty();
        }

        DeliveryMan best      = null;
        double      bestScore = -1;

        for (DeliveryMan driver : candidates) {
            double dist     = haversine(lat, lng, driver.getLatitude(), driver.getLongitude());
            long   workload = deliveryRepository.countActivesForLivreur(driver.getId());
            double rating   = driver.getRating() != null ? driver.getRating() : 0.0;

            double dScore = 1.0 / (1.0 + dist);
            double wScore = 1.0 / (1.0 + workload);
            double rScore = rating / 5.0;
            double zScore = zoneScore(driver, lat, lng);

            double total = W_DISTANCE * dScore + W_WORKLOAD * wScore + W_RATING * rScore + W_ZONE * zScore;

            log.debug("Driver {} | dist={:.2f}km | workload={} | rating={:.1f} | zone={:.1f} | score={:.4f}",
                    driver.getFullName(), dist, workload, rating, zScore, total);

            if (total > bestScore) {
                bestScore = total;
                best = driver;
            }
        }

        log.info("Best driver: {} (score={:.4f})", best.getFullName(), bestScore);
        return Optional.of(best);
    }

    // ── assignerAutomatiquement ───────────────────────────────────────────────

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public DeliveryResponseDTO assignerAutomatiquement(Long reservationId) {

        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found: " + reservationId));

        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException(
                    "Reservation must be CONFIRMED. Current: " + reservation.getStatus());
        }

        if (deliveryRepository.existsByReservationId(reservationId)) {
            throw new IllegalStateException(
                    "A delivery already exists for reservation #" + reservationId);
        }

        // ── Reference point ───────────────────────────────────────────────────
        double refLat, refLng;
        if (reservation.getDeliveryLat() != null && reservation.getDeliveryLng() != null) {
            refLat = reservation.getDeliveryLat();
            refLng = reservation.getDeliveryLng();
        } else {
            User vendor = reservation.getOffer().getVendor();
            refLat = vendor.getLatitude()  != null ? vendor.getLatitude()  : DEFAULT_LAT;
            refLng = vendor.getLongitude() != null ? vendor.getLongitude() : DEFAULT_LNG;
        }

        // ── Zone validation ───────────────────────────────────────────────────
        Optional<DeliveryZone> zone = findZoneForCoords(refLat, refLng);
        if (zone.isEmpty()) {
            log.warn("Client coords [{}, {}] are outside all active delivery zones", refLat, refLng);
        }

        // ── Best driver ───────────────────────────────────────────────────────
        DeliveryMan driver = selectBestDriver(refLat, refLng)
                .orElseThrow(() -> new IllegalStateException(
                        "No eligible drivers available."));

        // ── Route estimation (OSRM → Haversine fallback) ─────────────────────
        RouteEstimationService.RouteEstimate route =
            routeEstimationService.estimate(
                driver.getLatitude(), driver.getLongitude(),
                refLat, refLng);

        int prepMinutes   = Optional.ofNullable(reservation.getOffer().getPreparationTimeMinutes()).orElse(15);
        long etaTotalMins = route.etaMinutes(prepMinutes);
        LocalDateTime eta = LocalDateTime.now().plusMinutes(etaTotalMins);

        // ── SLA window = ETA + 20% buffer ─────────────────────────────────────
        int slaMinutes = (int) Math.max(defaultSlaMinutes, (long)(etaTotalMins * 1.20));

        // ── Pricing ───────────────────────────────────────────────────────────
        double fee = calculateDeliveryFee(route.distanceKm(), zone.orElse(null));

        // ── Persist ───────────────────────────────────────────────────────────
        Delivery delivery = Delivery.builder()
                .reservation(reservation)
                .livreur(driver)
                .status(DeliveryStatus.ASSIGNED)
                .distanceKm(route.distanceKm())
                .initialDistanceKm(route.distanceKm())
                .deliveryFee(fee)
                .preparationTimeMinutes(prepMinutes)
                .zone(zone.orElse(null))
                .estimatedDeliveryTime(eta)
                .slaMaxMinutes(slaMinutes)
                .build();

        driver.setAvailable(false);
        driver.setOnlineStatus(DeliveryManStatus.ON_DELIVERY);
        deliveryManRepository.save(driver);

        Delivery saved = deliveryRepository.save(delivery);

        log.info("Delivery #{} → driver {} | res #{} | {:.2f}km | ETA {}min | fee={} TND | SLA={}min",
                saved.getId(), driver.getFullName(), reservationId,
                route.distanceKm(), etaTotalMins, String.format("%.2f", fee), slaMinutes);

        // ── Simulation + notification ─────────────────────────────────────────
        double[] dest = resolveDestination(reservation);
        User vendor = reservation.getOffer().getVendor();
        double vendorLat = vendor.getLatitude()  != null ? vendor.getLatitude()  : DEFAULT_LAT;
        double vendorLng = vendor.getLongitude() != null ? vendor.getLongitude() : DEFAULT_LNG;
        simulationService.simulerMouvement(saved.getId(), driver.getId(),
            vendorLat, vendorLng, dest[0], dest[1]);
        notificationService.notifyClientDeliveryAssigned(saved);

        return mapToDTO(saved);
    }

    // ── mettreAJourPosition ───────────────────────────────────────────────────

    @Override
    public void mettreAJourPosition(Long livreurId, double lat, double lng) {
        DeliveryMan driver = deliveryManRepository.findById(livreurId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "DeliveryMan not found: " + livreurId));

        driver.setLatitude(lat);
        driver.setLongitude(lng);
        deliveryManRepository.save(driver);

        List<Delivery> actives = deliveryRepository.findActivesForLivreur(livreurId);
        for (Delivery d : actives) {
            double[] dest     = resolveDestination(d.getReservation());
            double remaining  = haversine(lat, lng, dest[0], dest[1]);
            int    progress   = computeProgress(d, remaining);
            long   etaMins    = Math.round((remaining / AVERAGE_SPEED_KMH) * 60);

            LivreurPositionDTO position = LivreurPositionDTO.builder()
                    .livreurId(livreurId)
                    .deliveryId(d.getId())
                    .latitude(lat)
                    .longitude(lng)
                    .timestamp(LocalDateTime.now())
                    .deliveryStatus(d.getStatus())
                    .remainingDistanceKm(Math.round(remaining * 1000.0) / 1000.0)
                    .etaMinutes(etaMins)
                    .progressPercent(progress)
                    .build();

            // Broadcast to all tracking subscribers (vendor map + client map)
            messagingTemplate.convertAndSend("/topic/tracking/" + d.getId(), position);
        }
    }

    // ── getTracking ───────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public TrackingResponseDTO getTracking(Long deliveryId) {
        Delivery d = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Delivery not found: " + deliveryId));

        DeliveryMan driver = d.getLivreur();
        double[]    dest   = resolveDestination(d.getReservation());

        double remaining = haversine(driver.getLatitude(), driver.getLongitude(), dest[0], dest[1]);
        int    progress  = computeProgress(d, remaining);
        long   etaMins   = Math.round((remaining / AVERAGE_SPEED_KMH) * 60);

        return TrackingResponseDTO.builder()
                .deliveryId(d.getId())
                .status(d.getStatus())
                .livreurLat(driver.getLatitude())
                .livreurLng(driver.getLongitude())
                .livreurName(driver.getFullName())
                .livreurRating(driver.getRating())
                .clientLat(dest[0])
                .clientLng(dest[1])
                .totalDistanceKm(d.getInitialDistanceKm())
                .remainingDistanceKm(Math.round(remaining * 1000.0) / 1000.0)
                .progressPercent(progress)
                .estimatedDeliveryTime(d.getEstimatedDeliveryTime())
                .etaMinutes(etaMins)
                .deliveryFee(d.getDeliveryFee())
                .zoneName(d.getZone() != null ? d.getZone().getName() : null)
                .clientRating(d.getClientRating())
                .build();
    }

    // ── failDelivery ──────────────────────────────────────────────────────────

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public DeliveryResponseDTO failDelivery(Long deliveryId, FailedReason reason,
                                             boolean autoReassign) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Delivery not found: " + deliveryId));

        if (delivery.getStatus() == DeliveryStatus.DELIVERED
                || delivery.getStatus() == DeliveryStatus.CANCELLED) {
            throw new IllegalStateException(
                    "Cannot fail a delivery in status: " + delivery.getStatus());
        }

        simulationService.stopSimulation(deliveryId);
        releaseDriver(delivery.getLivreur());

        // Track failed delivery count on driver
        DeliveryMan driver = delivery.getLivreur();
        driver.setTotalFailedDeliveries(
                (driver.getTotalFailedDeliveries() != null ? driver.getTotalFailedDeliveries() : 0) + 1);
        deliveryManRepository.save(driver);

        delivery.setStatus(DeliveryStatus.FAILED);
        delivery.setFailedReason(reason);
        Delivery saved = deliveryRepository.save(delivery);

        log.warn("Delivery #{} FAILED — reason: {}", deliveryId, reason);
        notificationService.createAndSend(
                saved.getReservation().getUser().getId(),
                "Your delivery failed (" + reason.name().replace('_', ' ') + "). We will reassign a new driver.",
                NotificationType.DELIVERY_FAILED,
                saved.getReservation().getId());

        if (autoReassign) {
            try {
                DeliveryResponseDTO reassigned = reassignDelivery(saved, driver.getId());
                saved.setReassignedToDeliveryId(reassigned.getId());
                deliveryRepository.save(saved);
                log.info("Auto-reassigned: new delivery #{}", reassigned.getId());
            } catch (Exception e) {
                log.error("Auto-reassignment failed for delivery #{}: {}",
                        deliveryId, e.getMessage());
            }
        }

        return mapToDTO(saved);
    }

    // ── cancelDelivery ────────────────────────────────────────────────────────

    @Override
    public DeliveryResponseDTO cancelDelivery(Long deliveryId) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Delivery not found: " + deliveryId));

        if (delivery.getStatus() == DeliveryStatus.PICKED_UP
                || delivery.getStatus() == DeliveryStatus.ON_THE_WAY_TO_CLIENT
                || delivery.getStatus() == DeliveryStatus.DELIVERED) {
            throw new IllegalStateException(
                    "Cannot cancel a delivery in status: " + delivery.getStatus());
        }

        simulationService.stopSimulation(deliveryId);
        releaseDriver(delivery.getLivreur());
        delivery.setStatus(DeliveryStatus.CANCELLED);
        return mapToDTO(deliveryRepository.save(delivery));
    }

    // ── rateDelivery ──────────────────────────────────────────────────────────

    @Override
    public DeliveryResponseDTO rateDelivery(Long deliveryId, int score, String comment) {
        if (score < 1 || score > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }

        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Delivery not found: " + deliveryId));

        if (delivery.getStatus() != DeliveryStatus.DELIVERED) {
            throw new IllegalStateException("Can only rate a DELIVERED delivery");
        }
        if (delivery.getClientRating() != null) {
            throw new IllegalStateException("Delivery #" + deliveryId + " has already been rated");
        }

        delivery.setClientRating(score);
        delivery.setClientRatingComment(comment);
        delivery.setRatedAt(LocalDateTime.now());
        Delivery saved = deliveryRepository.save(delivery);

        // Recalculate driver average rating
        DeliveryMan driver = delivery.getLivreur();
        List<Delivery> rated = deliveryRepository.findRatedDeliveriesForDriver(driver.getId());
        double avg = rated.stream()
                .mapToInt(Delivery::getClientRating)
                .average()
                .orElse(0.0);
        driver.setRating(Math.round(avg * 10.0) / 10.0);
        deliveryManRepository.save(driver);

        log.info("Delivery #{} rated {}/5 — driver {} new avg: {}",
                deliveryId, score, driver.getFullName(), driver.getRating());

        return mapToDTO(saved);
    }

    // ── getByReservation / getById ────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public DeliveryResponseDTO getByReservation(Long reservationId) {
        List<Delivery> activeDeliveries = deliveryRepository.findActiveByReservationIdOrderByCreatedAtDesc(reservationId);
        Optional<Delivery> deliveryOpt = !activeDeliveries.isEmpty()
                ? Optional.of(activeDeliveries.get(0))
                : deliveryRepository.findFirstByReservationIdOrderByCreatedAtDesc(reservationId);

        return mapToDTO(deliveryOpt
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No delivery for reservation: " + reservationId)));
    }

    @Override
    @Transactional(readOnly = true)
    public DeliveryResponseDTO getById(Long deliveryId) {
        return mapToDTO(deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Delivery not found: " + deliveryId)));
    }

    // ── updateDriverStatus ────────────────────────────────────────────────────

    @Override
    public void updateDriverStatus(Long driverId, DeliveryManStatus newStatus,
                                    Double latitude, Double longitude) {
        DeliveryMan driver = deliveryManRepository.findById(driverId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "DeliveryMan not found: " + driverId));

        DeliveryManStatus prev = driver.getOnlineStatus();

        // Guard: cannot go AVAILABLE while ON_DELIVERY
        if (newStatus == DeliveryManStatus.AVAILABLE
                && deliveryRepository.countActivesForLivreur(driverId) > 0) {
            throw new IllegalStateException(
                    "Cannot set AVAILABLE — driver has active deliveries");
        }

        driver.setOnlineStatus(newStatus);

        switch (newStatus) {
            case OFFLINE -> {
                driver.setAvailable(false);
                driver.setLastOfflineAt(LocalDateTime.now());
            }
            case AVAILABLE -> {
                driver.setAvailable(true);
                if (prev == DeliveryManStatus.OFFLINE) {
                    driver.setLastOnlineAt(LocalDateTime.now());
                }
            }
            case PAUSED -> driver.setAvailable(false);
            case ON_DELIVERY -> driver.setAvailable(false);
        }

        if (latitude != null)  driver.setLatitude(latitude);
        if (longitude != null) driver.setLongitude(longitude);

        deliveryManRepository.save(driver);
        log.info("Driver #{} ({}) → {}", driverId, driver.getFullName(), newStatus);
    }

    // ── getDeliveryAnalytics ──────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public DeliveryAnalyticsDTO getDeliveryAnalytics() {
        long total     = deliveryRepository.count();
        long delivered = deliveryRepository.countAllDelivered();
        long failed    = deliveryRepository.countAllFailed();
        long delayed   = deliveryRepository.countDelayed();

        double successRate = total > 0 ? (double) delivered / total * 100.0 : 0.0;

        // Average delivery time from drivers
        List<DeliveryMan> allDrivers = deliveryManRepository.findAll();

        double globalAvgMinutes = allDrivers.stream()
                .mapToDouble(DeliveryMan::averageDeliveryMinutes)
                .filter(v -> v > 0)
                .average()
                .orElse(0.0);

        long available = deliveryManRepository.countAvailableDrivers();

        // Driver leaderboard
        List<DeliveryAnalyticsDTO.DriverPerformanceDTO> leaderboard = allDrivers.stream()
                .map(d -> DeliveryAnalyticsDTO.DriverPerformanceDTO.builder()
                        .driverId(d.getId())
                        .driverName(d.getFullName())
                        .onlineStatus(d.getOnlineStatus().name())
                        .totalDeliveries(d.getTotalDeliveries() != null ? d.getTotalDeliveries() : 0)
                        .failedDeliveries(d.getTotalFailedDeliveries() != null ? d.getTotalFailedDeliveries() : 0)
                        .successRatePercent(Math.round(d.successRate() * 10.0) / 10.0)
                        .averageDeliveryMinutes(Math.round(d.averageDeliveryMinutes() * 10.0) / 10.0)
                        .rating(d.getRating() != null ? d.getRating() : 0.0)
                        .activeDeliveries(deliveryRepository.countActivesForLivreur(d.getId()))
                        .build())
                .sorted(Comparator.comparingLong(
                        DeliveryAnalyticsDTO.DriverPerformanceDTO::getTotalDeliveries).reversed())
                .collect(Collectors.toList());

        return DeliveryAnalyticsDTO.builder()
                .totalDeliveries(total)
                .deliveredCount(delivered)
                .failedCount(failed)
                .delayedCount(delayed)
                .successRatePercent(Math.round(successRate * 10.0) / 10.0)
                .averageDeliveryMinutes(Math.round(globalAvgMinutes * 10.0) / 10.0)
                .availableDriversNow(available)
                .driverLeaderboard(leaderboard)
                .build();
    }

    // ── startSimulation ───────────────────────────────────────────────────────

    @Override
    public DeliveryResponseDTO startSimulation(Long deliveryId) {
        Delivery delivery = deliveryRepository.findByIdWithDetails(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Delivery not found: " + deliveryId));

        DeliveryStatus status = delivery.getStatus();
        if (status == DeliveryStatus.DELIVERED
                || status == DeliveryStatus.FAILED
                || status == DeliveryStatus.CANCELLED) {
            throw new IllegalStateException(
                    "Cannot simulate a terminal delivery: " + status);
        }

        simulationService.stopSimulation(deliveryId);

        Reservation reservation = delivery.getReservation();
        User vendor = reservation.getOffer().getVendor();
        double vendorLat = vendor.getLatitude()  != null ? vendor.getLatitude()  : DEFAULT_LAT;
        double vendorLng = vendor.getLongitude() != null ? vendor.getLongitude() : DEFAULT_LNG;
        double[] dest = resolveDestination(reservation);

        simulationService.simulerMouvement(deliveryId, delivery.getLivreur().getId(),
                vendorLat, vendorLng, dest[0], dest[1]);

        log.info("Manual simulation (re)started for delivery #{}", deliveryId);
        return mapToDTO(delivery);
    }

    // ── getSimulationLocation ─────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public SimulationLocationDTO getSimulationLocation(Long deliveryId) {
        if (!deliveryRepository.existsById(deliveryId)) {
            throw new ResourceNotFoundException("Delivery not found: " + deliveryId);
        }
        return simulationService.getSimulationSnapshot(deliveryId);
    }

    // ── Internal helpers ──────────────────────────────────────────────────────

    private DeliveryResponseDTO reassignDelivery(Delivery failed, Long excludeDriverId) {
        Reservation res  = failed.getReservation();
        double[]    dest = resolveDestination(res);

        DeliveryMan newDriver = selectBestDriver(dest[0], dest[1], excludeDriverId)
                .orElseThrow(() -> new IllegalStateException(
                        "No available drivers for reassignment"));

        RouteEstimationService.RouteEstimate route =
            routeEstimationService.estimate(
                newDriver.getLatitude(), newDriver.getLongitude(),
                dest[0], dest[1]);

        int  prep   = Optional.ofNullable(res.getOffer().getPreparationTimeMinutes()).orElse(15);
        long eta    = route.etaMinutes(prep);
        double fee  = calculateDeliveryFee(route.distanceKm(), failed.getZone());

        Delivery replacement = Delivery.builder()
                .reservation(res)
                .livreur(newDriver)
                .status(DeliveryStatus.ASSIGNED)
                .distanceKm(route.distanceKm())
                .initialDistanceKm(route.distanceKm())
                .deliveryFee(fee)
                .preparationTimeMinutes(prep)
                .zone(failed.getZone())
                .estimatedDeliveryTime(LocalDateTime.now().plusMinutes(eta))
                .slaMaxMinutes((int) Math.max(defaultSlaMinutes, (long)(eta * 1.20)))
                .build();

        newDriver.setAvailable(false);
        newDriver.setOnlineStatus(DeliveryManStatus.ON_DELIVERY);
        deliveryManRepository.save(newDriver);

        Delivery saved = deliveryRepository.save(replacement);

        User vendor = res.getOffer().getVendor();
        double vendorLat = vendor.getLatitude()  != null ? vendor.getLatitude()  : DEFAULT_LAT;
        double vendorLng = vendor.getLongitude() != null ? vendor.getLongitude() : DEFAULT_LNG;
        simulationService.simulerMouvement(saved.getId(), newDriver.getId(),
            vendorLat, vendorLng, dest[0], dest[1]);
        notificationService.createAndSend(
                res.getUser().getId(),
                "A new driver has been assigned: " + newDriver.getFullName(),
                NotificationType.DELIVERY_REASSIGNED,
                res.getId());

        return mapToDTO(saved);
    }

    private void releaseDriver(DeliveryMan driver) {
        long remaining = deliveryRepository.countActivesForLivreur(driver.getId());
        if (remaining <= 1) {
            driver.setAvailable(true);
            driver.setOnlineStatus(DeliveryManStatus.AVAILABLE);
        }
        deliveryManRepository.save(driver);
    }

    private double zoneScore(DeliveryMan driver, double lat, double lng) {
        if (driver.getZone() == null) return 0.7; // unrestricted — neutral bonus
        DeliveryZone z = driver.getZone();
        double dist = haversine(z.getCenterLat(), z.getCenterLng(), lat, lng);
        return dist <= z.getRadiusKm() ? 1.0 : 0.0;
    }

    private Optional<DeliveryZone> findZoneForCoords(double lat, double lng) {
        return deliveryZoneRepository.findByActiveTrue().stream()
                .filter(z -> haversine(z.getCenterLat(), z.getCenterLng(), lat, lng) <= z.getRadiusKm())
                .findFirst();
    }

    private double calculateDeliveryFee(double distanceKm, DeliveryZone zone) {
        double base  = zone != null ? zone.getBaseDeliveryFee() : 2.0;
        double perKm = zone != null ? zone.getPerKmRate()       : 0.5;
        double fee   = base + distanceKm * perKm;

        int     hour   = LocalTime.now().getHour();
        boolean isPeak = (hour >= 12 && hour <= 14) || (hour >= 18 && hour <= 21);
        if (isPeak) fee *= PEAK_MULTIPLIER;

        return Math.round(fee * 100.0) / 100.0;
    }

    private int computeProgress(Delivery d, double remainingKm) {
        Double initial = d.getInitialDistanceKm();
        if (initial == null || initial <= 0) return 0;
        return (int) Math.min(100, Math.max(0,
                Math.round(((initial - remainingKm) / initial) * 100)));
    }

    private double[] resolveDestination(Reservation res) {
        if (res.getDeliveryLat() != null && res.getDeliveryLng() != null) {
            return new double[]{ res.getDeliveryLat(), res.getDeliveryLng() };
        }
        User client = res.getUser();
        return new double[]{
            client.getLatitude()  != null ? client.getLatitude()  : DEFAULT_LAT,
            client.getLongitude() != null ? client.getLongitude() : DEFAULT_LNG
        };
    }

    // ── Mapper ────────────────────────────────────────────────────────────────

    private DeliveryResponseDTO mapToDTO(Delivery d) {
        Reservation res    = d.getReservation();
        double[]    dest   = resolveDestination(res);
        DeliveryMan driver = d.getLivreur();

        Double  remaining = null;
        Integer progress  = null;
        if (driver.getLatitude() != null && driver.getLongitude() != null) {
            double rem = haversine(driver.getLatitude(), driver.getLongitude(), dest[0], dest[1]);
            remaining  = Math.round(rem * 1000.0) / 1000.0;
            progress   = computeProgress(d, rem);
        }

        return DeliveryResponseDTO.builder()
                .id(d.getId())
                .reservationId(res.getId())
                .livreurId(driver.getId())
                .livreurName(driver.getFullName())
                .livreurLat(driver.getLatitude())
                .livreurLng(driver.getLongitude())
                .livreurRating(driver.getRating())
                .clientLat(dest[0])
                .clientLng(dest[1])
                .zoneId(d.getZone() != null ? d.getZone().getId() : null)
                .zoneName(d.getZone() != null ? d.getZone().getName() : null)
                .status(d.getStatus())
                .distanceKm(d.getDistanceKm())
                .initialDistanceKm(d.getInitialDistanceKm())
                .progressPercent(progress)
                .deliveryFee(d.getDeliveryFee())
                .preparationTimeMinutes(d.getPreparationTimeMinutes())
                .failedReason(d.getFailedReason())
                .reassignedToDeliveryId(d.getReassignedToDeliveryId())
                .clientRating(d.getClientRating())
                .clientRatingComment(d.getClientRatingComment())
                .ratedAt(d.getRatedAt())
                .estimatedDeliveryTime(d.getEstimatedDeliveryTime())
                .actualDeliveryTime(d.getActualDeliveryTime())
                .createdAt(d.getCreatedAt())
                .build();
    }
}
