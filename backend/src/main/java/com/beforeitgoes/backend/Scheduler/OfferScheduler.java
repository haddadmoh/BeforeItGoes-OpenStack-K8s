package com.beforeitgoes.backend.Scheduler;

import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class OfferScheduler {

    private final OfferService offerService;

    /**
     * Expire les offres ACTIVE dont le pickupEndTime est dépassé.
     * Tourne toutes les 30 secondes.
     *
     * Pour production : cron = "0 *\/5 * * * *" (toutes les 5 minutes)
     */
    @Scheduled(fixedDelay = 30_000)
    public void expireOverdueOffers() {
        log.info("⏰ OfferScheduler: checking for overdue offers…");
        offerService.expireOverdueOffers();
    }
}