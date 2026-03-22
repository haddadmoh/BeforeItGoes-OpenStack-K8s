package com.beforeitgoes.backend.Scheduler;

import com.beforeitgoes.backend.Services.servicesMarketPlace.ReservationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationScheduler {

    private final ReservationService reservationService;

    /**
     * Expire les réservations CONFIRMED dont le pickupTime est dépassé.
     * Tourne toutes les 5 minutes.
     *
     * cron: "0 *\/5 * * * *" → toutes les 5 minutes
     * Pour tester rapidement : fixedDelay = 60_000 (toutes les 1 minute)
     */
    @Scheduled(fixedDelay = 30_000)
    public void expireOverdueReservations() {
        log.info("⏰ Scheduler: checking for overdue reservations…");
        reservationService.expireOverdueReservations();
    }
}