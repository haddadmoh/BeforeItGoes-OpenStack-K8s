package com.beforeitgoes.backend.Config;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Delivery;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryStatus;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliverySimulationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Restarts simulations for active deliveries after a backend restart.
 * Runs once after the full application context is ready (WebSocket broker included).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SimulationRecoveryService {

    private static final double DEFAULT_LAT = 36.8190;
    private static final double DEFAULT_LNG = 10.1658;

    private final DeliveryRepository       deliveryRepository;
    private final DeliverySimulationService simulationService;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional(readOnly = true)
    public void restartActiveSimulations() {
        List<Delivery> active = deliveryRepository.findAllActiveWithDetails();
        if (active.isEmpty()) {
            log.info("SimulationRecovery: no active deliveries to resume");
            return;
        }

        log.info("SimulationRecovery: resuming {} active deliveries", active.size());

        for (Delivery delivery : active) {
            if (delivery.getStatus() == DeliveryStatus.DELIVERED
                    || delivery.getStatus() == DeliveryStatus.FAILED
                    || delivery.getStatus() == DeliveryStatus.CANCELLED) {
                continue;
            }

            try {
                var driver     = delivery.getLivreur();
                var reservation = delivery.getReservation();
                var vendor     = reservation.getOffer().getVendor();
                double vendorLat = vendor.getLatitude()  != null ? vendor.getLatitude()  : DEFAULT_LAT;
                double vendorLng = vendor.getLongitude() != null ? vendor.getLongitude() : DEFAULT_LNG;

                double clientLat, clientLng;
                if (reservation.getDeliveryLat() != null && reservation.getDeliveryLng() != null) {
                    clientLat = reservation.getDeliveryLat();
                    clientLng = reservation.getDeliveryLng();
                } else {
                    var client = reservation.getUser();
                    clientLat = client.getLatitude()  != null ? client.getLatitude()  : DEFAULT_LAT;
                    clientLng = client.getLongitude() != null ? client.getLongitude() : DEFAULT_LNG;
                }

                simulationService.simulerMouvement(
                    delivery.getId(), driver.getId(),
                    vendorLat, vendorLng,
                    clientLat, clientLng
                );

                log.info("SimulationRecovery: resumed delivery #{} (status={}, driver={})",
                    delivery.getId(), delivery.getStatus(), driver.getFullName());

            } catch (Exception e) {
                log.error("SimulationRecovery: failed to resume delivery #{}: {}",
                    delivery.getId(), e.getMessage());
            }
        }
    }
}
