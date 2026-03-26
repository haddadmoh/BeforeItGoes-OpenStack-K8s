package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Repositories.Events.EventParticipationRepository;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Services.Events.IEventStatsServices;
import com.beforeitgoes.backend.dto.Events.EventStatsDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class EventStatsServicesImpl implements IEventStatsServices {

    @Autowired
    private final EventRepository eventRepository;
    @Autowired
    private final EventParticipationRepository eventParticipationRepository;

    @Override
    public EventStatsDto getStats() {

        // ─── Most popular event ───────────────────
        Event mostPopular = eventRepository.findMostPopularEvent();
        String mostPopularTitle = mostPopular != null ? mostPopular.getTitle() : "N/A";
        long mostPopularCount = mostPopular != null ? mostPopular.getParticipations().size() : 0;

        return EventStatsDto.builder()
                // event counts
                .totalEvents(eventRepository.count())
                .upcomingEvents(eventRepository.countByStatus(EventStatus.UPCOMING))
                .ongoingEvents(eventRepository.countByStatus(EventStatus.ONGOING))
                .finishedEvents(eventRepository.countByStatus(EventStatus.FINISHED))
                .cancelledEvents(eventRepository.countByStatus(EventStatus.CANCELLED))
                // by category
                .marketEvents(eventRepository.countByCategory(EventCategory.MARKET))
                .workshopEvents(eventRepository.countByCategory(EventCategory.WORKSHOP))
                .campaignEvents(eventRepository.countByCategory(EventCategory.CAMPAIGN))
                .collectionEvents(eventRepository.countByCategory(EventCategory.COLLECTION))
                .otherEvents(eventRepository.countByCategory(EventCategory.OTHER))
                // participations
                .totalParticipations(eventParticipationRepository.count())
                .registeredParticipations(eventParticipationRepository.countByStatus(ParticipationStatus.REGISTERED))
                .attendedParticipations(eventParticipationRepository.countByStatus(ParticipationStatus.ATTENDED))
                .cancelledParticipations(eventParticipationRepository.countByStatus(ParticipationStatus.CANCELLED))
                // highlights
                .mostPopularEventTitle(mostPopularTitle)
                .mostPopularEventParticipantCount(mostPopularCount)
                .build();
    }
}
