package com.beforeitgoes.backend.Services.Events;

import com.beforeitgoes.backend.dto.Events.EventStatsDto;
import com.beforeitgoes.backend.dto.Events.EventsStatsDto;
import com.beforeitgoes.backend.dto.Events.ParticipationStatsDto;
import com.beforeitgoes.backend.dto.Events.UpcomingEventDto;

import java.util.List;

public interface IEventStatsServices {
    EventStatsDto getStats();
    ParticipationStatsDto getParticipationStats();
    EventsStatsDto getEventsStats();
    List<UpcomingEventDto> getUpcomingEventsWithCounts();
}