package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import com.beforeitgoes.backend.Repositories.Events.EventParticipationRepository;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Services.Events.IEventParticipationServices;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@AllArgsConstructor
public class EventParticipationServicesImpl implements IEventParticipationServices {

    @Autowired
    private final EventParticipationRepository eventParticipationRepository;

    @Autowired
    private final EventRepository eventRepository;

    @Override
    public EventParticipation ajouterParticipation(EventParticipation participation) {
        Event event = eventRepository.findById(participation.getEvent().getId()).get();

        // guard 1 — check event status
        if (event.getStatus() == EventStatus.CANCELLED ||
                event.getStatus() == EventStatus.FINISHED ||
                event.getStatus() == EventStatus.FULL) {
            throw new RuntimeException("Cannot register: event is " + event.getStatus());
        }

        // guard 2 — check available spots
        if (event.getAvailableSpots() != null && event.getAvailableSpots() <= 0) {
            throw new RuntimeException("Cannot register: no spots available");
        }

        // save participation
        EventParticipation saved = eventParticipationRepository.save(participation);

        // decrement available spots
        if (event.getAvailableSpots() != null) {
            event.setAvailableSpots(event.getAvailableSpots() - 1);

            // if no spots left → mark as FULL
            if (event.getAvailableSpots() == 0) {
                event.setStatus(EventStatus.FULL);
            }

            eventRepository.save(event);
        }

        return saved;
    }

    @Override
    public List<EventParticipation> afficherParticipations() {
        return eventParticipationRepository.findAll();
    }

    @Override
    public EventParticipation afficherParticipationSelonId(long id) {
        return eventParticipationRepository.findById(id).get();
    }

    @Override
    public EventParticipation modifierParticipation(EventParticipation participation) {
        EventParticipation existing = eventParticipationRepository.findById(participation.getId()).get();

        // if status is being changed to CANCELLED, set cancelledAt
        if (participation.getStatus() == ParticipationStatus.CANCELLED
                && existing.getStatus() != ParticipationStatus.CANCELLED) {
            participation.setCancelledAt(LocalDateTime.now());
        }

        // preserve registeredAt since it's updatable = false
        participation.setRegisteredAt(existing.getRegisteredAt());

        return eventParticipationRepository.save(participation);
    }

    @Override
    public void supprimerParticipation(long id) {
        eventParticipationRepository.deleteById(id);
    }

    @Override
    public EventParticipation annulerParticipation(long id) {
        EventParticipation participation = eventParticipationRepository.findById(id).get();

        // only cancel if currently REGISTERED
        if (participation.getStatus() != ParticipationStatus.REGISTERED) {
            throw new RuntimeException("Only REGISTERED participations can be cancelled");
        }

        participation.setStatus(ParticipationStatus.CANCELLED);
        participation.setCancelledAt(LocalDateTime.now());
        eventParticipationRepository.save(participation);

        // give the spot back
        Event event = participation.getEvent();
        if (event.getAvailableSpots() != null) {
            event.setAvailableSpots(event.getAvailableSpots() + 1);

            // if event was FULL, reopen it
            if (event.getStatus() == EventStatus.FULL) {
                event.setStatus(EventStatus.UPCOMING);
            }

            eventRepository.save(event);
        }

        return participation;
    }
}
