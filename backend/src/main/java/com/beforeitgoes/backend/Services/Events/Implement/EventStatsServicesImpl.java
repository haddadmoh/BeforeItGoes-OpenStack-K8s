package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Repositories.Events.EventParticipationRepository;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Services.Events.IEventStatsServices;
import com.beforeitgoes.backend.dto.Events.EventStatsDto;
import com.beforeitgoes.backend.dto.Events.EventsStatsDto;
import com.beforeitgoes.backend.dto.Events.ParticipationStatsDto;
import com.beforeitgoes.backend.dto.Events.UpcomingEventDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.List;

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

    // ─── New: Participation stats strip ───────────
    @Override
    public ParticipationStatsDto getParticipationStats() {
        long total    = eventParticipationRepository.count();
        long active   = eventParticipationRepository.countActiveRegistrations();
        long attended = eventParticipationRepository.countByStatus(ParticipationStatus.ATTENDED);
        long noShows  = eventParticipationRepository.countNoShows();

        // attendance rate: attended / (attended + no-shows) * 100
        // = people who attended a finished event / all who should have
        double rate = 0.0;
        long denominator = attended + noShows;
        if (denominator > 0) {
            rate = Math.round((attended * 1000.0) / denominator) / 10.0; // 1 decimal
        }

        return ParticipationStatsDto.builder()
                .totalRegistrations(total)
                .activeRegistrations(active)
                .attendedCount(attended)
                .attendanceRate(rate)
                .build();
    }

    // ─── New: Events page stats strip ─────────────
    @Override
    public EventsStatsDto getEventsStats() {
        long total = eventRepository.count();

        long active = eventRepository.countByStatus(EventStatus.UPCOMING)
                + eventRepository.countByStatus(EventStatus.ONGOING)
                + eventRepository.countByStatus(EventStatus.FULL);

        // this month = first day at 00:00 → last day at 23:59:59
        YearMonth thisMonth = YearMonth.now();
        LocalDateTime start = thisMonth.atDay(1).atStartOfDay();
        LocalDateTime end   = thisMonth.atEndOfMonth().atTime(LocalTime.MAX);
        long thisMonthCount = eventRepository.countEventsInRange(start, end);

        return EventsStatsDto.builder()
                .totalEvents(total)
                .activeEvents(active)
                .eventsThisMonth(thisMonthCount)
                .build();
    }

    // ─── New: Upcoming events with registered count ─
    @Override
    public List<UpcomingEventDto> getUpcomingEventsWithCounts() {
        List<Event> events = eventRepository.findUpcomingAndOngoing(PageRequest.of(0, 10));
        return events.stream()
                .map(e -> {
                    long count = eventParticipationRepository
                            .countByEventIdAndStatus(e.getId(), ParticipationStatus.REGISTERED);
                    return UpcomingEventDto.from(e, count);
                })
                .toList();
    }
}