package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Events.EventParticipationRepository;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.Events.IEventParticipationServices;
import lombok.AllArgsConstructor;
import lombok.NonNull;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@AllArgsConstructor
public class EventParticipationServicesImpl implements IEventParticipationServices {

    private final EventParticipationRepository eventParticipationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    @Override
    public EventParticipation ajouterParticipation(long eventId, String username) {
        User user = userRepository.findByEmailIgnoreCase(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found: " + eventId));

        // Check if a participation already exists for this user+event
        Optional<EventParticipation> existing =
                eventParticipationRepository.findByUserIdAndEventId(user.getId(), eventId);

        if (existing.isPresent()) {
            EventParticipation p = existing.get();
            if (p.getStatus() == ParticipationStatus.CANCELLED) {
                // Reactivate the cancelled participation instead of inserting a new row
                p.setStatus(ParticipationStatus.REGISTERED);
                p.setCancelledAt(null);
                p.setRegisteredAt(LocalDateTime.now());
                return getEventParticipation(event, p);
            }
            // Already REGISTERED — just return existing, no error
            return p;
        }

        EventParticipation participation = EventParticipation.builder()
                .user(user)
                .event(event)
                .build();

        return getEventParticipation(event, participation);
    }

    @NonNull
    private EventParticipation getEventParticipation(Event event, EventParticipation participation) {
        EventParticipation saved = eventParticipationRepository.save(participation);

        if (event.getAvailableSpots() != null) {
            event.setAvailableSpots(event.getAvailableSpots() - 1);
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
    public List<EventParticipation> afficherParticipationsParUtilisateur(String username) {
        User user = userRepository.findByEmailIgnoreCase(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        return eventParticipationRepository.findByUserId(user.getId())
                .stream()
                .filter(p -> !(p.getEvent().getStatus() == EventStatus.CANCELLED
                        && p.getEvent().getEndDate().isBefore(cutoff)))
                .toList();
    }

    @Override
    public EventParticipation afficherParticipationSelonId(long id) {
        return eventParticipationRepository.findById(id).get();
    }

    @Override
    public EventParticipation modifierParticipation(EventParticipation participation) {
        EventParticipation existing = eventParticipationRepository.findById(participation.getId()).get();

        if (participation.getStatus() == ParticipationStatus.CANCELLED
                && existing.getStatus() != ParticipationStatus.CANCELLED) {
            participation.setCancelledAt(LocalDateTime.now());
        }

        participation.setRegisteredAt(existing.getRegisteredAt());
        return eventParticipationRepository.save(participation);
    }

    @Override
    public void supprimerParticipation(long id) {
        eventParticipationRepository.deleteById(id);
    }

    @Override
    public EventParticipation annulerParticipation(long id) {
        EventParticipation participation = eventParticipationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Participation not found: " + id));

        if (participation.getStatus() != ParticipationStatus.REGISTERED) {
            throw new RuntimeException("Only REGISTERED participations can be cancelled");
        }

        participation.setStatus(ParticipationStatus.CANCELLED);
        participation.setCancelledAt(LocalDateTime.now());
        eventParticipationRepository.save(participation);

        Event event = participation.getEvent();
        if (event.getAvailableSpots() != null) {
            event.setAvailableSpots(event.getAvailableSpots() + 1);
            if (event.getStatus() == EventStatus.FULL) {
                event.setStatus(EventStatus.UPCOMING);
            }
            eventRepository.save(event);
        }

        return participation;
    }

    @Override
    public Optional<EventParticipation> findByUsernameAndEvent(String username, long eventId) {
        User user = userRepository.findByEmailIgnoreCase(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
        return eventParticipationRepository.findByUserIdAndEventId(user.getId(), eventId);
    }
}