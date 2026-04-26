package com.beforeitgoes.backend.listeners;

import com.beforeitgoes.backend.events.ReservationCreatedEvent;
import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationEventListener {

    private final NotificationService notificationService;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleReservationCreated(ReservationCreatedEvent event) {

        try {
            notificationService.notifyVendorNewReservationById(event.reservationId());
        } catch (Exception e) {
            log.warn("Notification failed for reservation {}: {}",
                    event.reservationId(), e.getMessage());
        }
    }
}