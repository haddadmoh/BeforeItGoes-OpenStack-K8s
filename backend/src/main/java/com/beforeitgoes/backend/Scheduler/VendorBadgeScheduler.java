package com.beforeitgoes.backend.Scheduler;

import com.beforeitgoes.backend.Services.servicesMarketPlace.VendorAnalyticsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class VendorBadgeScheduler {

    private final VendorAnalyticsService vendorAnalyticsService;

    // ✅ Toutes les 24h à minuit
    @Scheduled(fixedDelay = 30_000)
    public void updateVendorBadges() {
        log.info("🏷️ VendorBadgeScheduler: updating vendor badges...");
        vendorAnalyticsService.updateBadges();
    }
}