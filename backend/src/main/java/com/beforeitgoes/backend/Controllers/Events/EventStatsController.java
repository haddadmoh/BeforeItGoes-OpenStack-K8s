package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Services.Events.Implement.EventStatsServicesImpl;
import com.beforeitgoes.backend.dto.Events.EventStatsDto;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@AllArgsConstructor
@RequestMapping("/EventStats")
public class EventStatsController {

    private final EventStatsServicesImpl eventStatsService;

    @GetMapping("/getStats")
    EventStatsDto getStats() {
        return eventStatsService.getStats();
    }
}