package com.beforeitgoes.backend.Scheduler;

import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
@AllArgsConstructor
@Slf4j
public class EventScheduler {

    private final EventRepository eventRepository;

    @Scheduled(fixedRate = 60000) // runs every 60 seconds
    public void updateEventStatuses() {
        LocalDateTime now = LocalDateTime.now();
        List<Event> events = eventRepository.findAll();
        int updatedCount = 0;

        for (Event event : events) {

            // never touch cancelled events
            if (event.getStatus() == EventStatus.CANCELLED) {
                continue;
            }

            EventStatus newStatus;

            if (now.isBefore(event.getStartDate())) {
                newStatus = EventStatus.UPCOMING;
            } else if (!now.isBefore(event.getStartDate()) && !now.isAfter(event.getEndDate())) {
                newStatus = EventStatus.ONGOING;
            } else {
                newStatus = EventStatus.FINISHED;
            }

            if (event.getStatus() != newStatus) {
                event.setStatus(newStatus);
                eventRepository.save(event);
                updatedCount++;
                log.info("Event [{}] status updated to: {}", event.getTitle(), newStatus);
            }
        }

        log.info("Scheduler ran at {} — {} event(s) updated", now, updatedCount);
    }
}