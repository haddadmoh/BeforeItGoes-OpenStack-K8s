package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Services.Events.Implement.EventStatsServicesImpl;
import com.beforeitgoes.backend.dto.Events.EventStatsDto;
import com.beforeitgoes.backend.dto.Events.EventsStatsDto;
import com.beforeitgoes.backend.dto.Events.ParticipationStatsDto;
import com.beforeitgoes.backend.dto.Events.UpcomingEventDto;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/EventStats")
public class EventStatsController {

    private final EventStatsServicesImpl eventStatsService;

    // Existing — public
    @GetMapping("/getStats")
    public EventStatsDto getStats() {
        return eventStatsService.getStats();
    }

    // New — admin (JWT protected by default)
    @GetMapping("/getParticipationStats")
    public ParticipationStatsDto getParticipationStats() {
        return eventStatsService.getParticipationStats();
    }

    @GetMapping("/getEventsStats")
    public EventsStatsDto getEventsStats() {
        return eventStatsService.getEventsStats();
    }

    @GetMapping("/getUpcomingEventsWithCounts")
    public List<UpcomingEventDto> getUpcomingEventsWithCounts() {
        return eventStatsService.getUpcomingEventsWithCounts();
    }
}