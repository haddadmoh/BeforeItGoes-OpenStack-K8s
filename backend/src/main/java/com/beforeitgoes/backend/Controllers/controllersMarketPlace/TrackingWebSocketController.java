package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Delivery;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryManRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.IncomingPositionDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.LivreurPositionDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.time.LocalDateTime;
import java.util.List;

/**
 * WebSocket STOMP controller for real-time GPS tracking.
 * DeliveryMan is a simulation entity — no authentication required.
 *
 * Flow:
 *   [Simulation] → STOMP send → /app/position/{livreurId}
 *       → persist lat/lng to DeliveryMan
 *       → broadcast → /topic/tracking/{deliveryId}
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class TrackingWebSocketController {

    private final SimpMessagingTemplate  messagingTemplate;
    private final DeliveryManRepository  deliveryManRepository;
    private final DeliveryRepository     deliveryRepository;

    @MessageMapping("/position/{livreurId}")
    public void handlePositionUpdate(
            @DestinationVariable Long livreurId,
            IncomingPositionDTO incoming) {

        // Validate payload
        if (incoming.getLatitude() == null || incoming.getLongitude() == null) {
            log.warn("⚠️ Null coords for driver #{} — message discarded", livreurId);
            return;
        }

        double lat = incoming.getLatitude();
        double lng = incoming.getLongitude();

        // Persist new position
        deliveryManRepository.findById(livreurId).ifPresentOrElse(
            driver -> {
                driver.setLatitude(lat);
                driver.setLongitude(lng);
                deliveryManRepository.save(driver);
            },
            () -> log.warn("⚠️ DeliveryMan #{} not found — position not persisted", livreurId)
        );

        // Broadcast to all active deliveries for this driver
        List<Delivery> actives = deliveryRepository.findActivesForLivreur(livreurId);

        if (actives.isEmpty()) {
            log.debug("📍 Position received for driver #{} — no active delivery", livreurId);
            return;
        }

        for (Delivery delivery : actives) {
            LivreurPositionDTO payload = LivreurPositionDTO.builder()
                    .livreurId(livreurId)
                    .deliveryId(delivery.getId())
                    .latitude(lat)
                    .longitude(lng)
                    .timestamp(LocalDateTime.now())
                    .deliveryStatus(delivery.getStatus())
                    .build();

            messagingTemplate.convertAndSend("/topic/tracking/" + delivery.getId(), payload);

            log.debug("📡 Tracking #{} ← driver #{} [{}, {}]",
                    delivery.getId(), livreurId, lat, lng);
        }
    }
}
