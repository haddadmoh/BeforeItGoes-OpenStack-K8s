package com.beforeitgoes.backend.Services.Dons_Reclamations;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DonationReminderJob {

    private final DonationReminderService reminderService;

    @Scheduled(fixedRate = 3600000)
    public void checkPendingDonations() {
        log.info("⏰ [JOB] Checking pending donations for reminders...");
        try {
            reminderService.processReminders();
        } catch (Exception e) {
            log.error("❌ [JOB] Error during reminder processing: {}", e.getMessage(), e);
        }
    }
}