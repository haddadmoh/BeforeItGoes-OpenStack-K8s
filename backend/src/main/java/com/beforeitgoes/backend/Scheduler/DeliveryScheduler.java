package com.beforeitgoes.backend.Scheduler;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryManRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliveryService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Periodic jobs for delivery lifecycle management:
 *
 * 1. SLA monitoring  — flags overdue deliveries as DELAYED
 * 2. Timeout watch   — reassigns if driver doesn't accept within N minutes
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DeliveryScheduler {

    /** Minutes after assignment before treating as timed-out (driver never accepted) */
    @Value("${delivery.sla.assignment-timeout-minutes:10}")
    private int assignmentTimeoutMinutes;

    private final DeliveryRepository    deliveryRepository;
    private final DeliveryManRepository deliveryManRepository;
    private final DeliveryService       deliveryService;
    private final NotificationService   notificationService;

    // ── SLA: flag overdue deliveries every 2 minutes ─────────────────────────

    @Scheduled(fixedDelayString = "${delivery.sla.check-interval-ms:120000}")
    @Transactional
    public void checkSlaBreaches() {
        List<Delivery> overdue = deliveryRepository.findOverdueSlaDeliveries(LocalDateTime.now());
        if (overdue.isEmpty()) return;

        log.warn("SLA breach detected: {} deliveries overdue", overdue.size());

        for (Delivery delivery : overdue) {
            delivery.setDelayed(true);
            delivery.setSlaBreachedAt(LocalDateTime.now());
            deliveryRepository.save(delivery);

            Long clientId = delivery.getReservation().getUser().getId();
            Long reservationId = delivery.getReservation().getId();

            notificationService.createAndSend(
                clientId,
                "⚠️ Your delivery is taking longer than expected. We apologize for the delay.",
                NotificationType.DELIVERY_DELAYED,
                reservationId
            );

            Long vendorId = delivery.getReservation().getOffer().getVendor().getId();
            notificationService.createAndSend(
                vendorId,
                "⚠️ Delivery #" + delivery.getId() + " for reservation #" + reservationId +
                    " has exceeded its SLA. Driver: " + delivery.getLivreur().getFullName(),
                NotificationType.DELIVERY_DELAYED,
                reservationId
            );

            log.warn("Delivery #{} flagged DELAYED (SLA breached at {})",
                    delivery.getId(), delivery.getSlaBreachedAt());
        }
    }

    // ── Timeout: reassign if driver never accepted within N minutes ───────────

    @Scheduled(fixedDelayString = "${delivery.sla.timeout-check-interval-ms:60000}")
    @Transactional
    public void checkAssignmentTimeouts() {
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(assignmentTimeoutMinutes);
        List<Delivery> timedOut = deliveryRepository.findTimedOutAssignments(cutoff);
        if (timedOut.isEmpty()) return;

        log.warn("Assignment timeout: {} deliveries stuck in ASSIGNED", timedOut.size());

        for (Delivery delivery : timedOut) {
            log.warn("Delivery #{} timed out — driver {} never accepted. Reassigning…",
                    delivery.getId(), delivery.getLivreur().getFullName());

            try {
                deliveryService.failDelivery(
                    delivery.getId(),
                    FailedReason.DRIVER_UNAVAILABLE,
                    true   // auto-reassign
                );

                Long clientId = delivery.getReservation().getUser().getId();
                notificationService.createAndSend(
                    clientId,
                    "Your previous driver did not respond. We are assigning a new driver now.",
                    NotificationType.DRIVER_TIMEOUT,
                    delivery.getReservation().getId()
                );
            } catch (Exception e) {
                log.error("Failed to reassign timed-out delivery #{}: {}",
                        delivery.getId(), e.getMessage());
            }
        }
    }
}
