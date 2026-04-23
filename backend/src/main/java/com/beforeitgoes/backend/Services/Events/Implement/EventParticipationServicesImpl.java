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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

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

        Optional<EventParticipation> existing =
                eventParticipationRepository.findByUserIdAndEventId(user.getId(), eventId);

        // CASE 1: Participation already exists
        if (existing.isPresent()) {
            EventParticipation p = existing.get();

            // Reactivate if cancelled
            if (p.getStatus() == ParticipationStatus.CANCELLED) {

                decrementAvailableSpots(event);

                p.setStatus(ParticipationStatus.REGISTERED);
                p.setCancelledAt(null);
                p.setRegisteredAt(LocalDateTime.now());           // add this
                p.setQrToken(UUID.randomUUID().toString());        // add this
                p.setQrUsed(false);                               // add this

                return eventParticipationRepository.save(p);
            }

            // Already registered → just return
            return p;
        }

        // CASE 2: New participation
        decrementAvailableSpots(event);

        EventParticipation participation = EventParticipation.builder()
                .user(user)
                .event(event)
                .build();

        return eventParticipationRepository.save(participation);
    }

    private void decrementAvailableSpots(Event event) {

        if (event.getAvailableSpots() == null) {
            return;
        }

        if (event.getAvailableSpots() <= 0) {
            throw new RuntimeException("No spots available for this event");
        }

        event.setAvailableSpots(event.getAvailableSpots() - 1);

        if (event.getAvailableSpots() == 0) {
            event.setStatus(EventStatus.FULL);
        }

        eventRepository.save(event);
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
                .filter(p -> {
                    var event = p.getEvent();
                    boolean pastCutoff = event.getEndDate().isBefore(cutoff);

                    // Rule 1: Event CANCELLED by admin → remove 24h after end date
                    if (event.getStatus() == EventStatus.CANCELLED && pastCutoff) {
                        return false;
                    }

                    // Rule 2: Event FINISHED and user did NOT attend → remove 24h after end date
                    //         (if user ATTENDED, keep forever — their history)
                    if (event.getStatus() == EventStatus.FINISHED
                            && p.getStatus() != ParticipationStatus.ATTENDED
                            && pastCutoff) {
                        return false;
                    }

                    return true;
                })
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

    @Override
    public EventParticipation marquerAssiste(long id) {
        EventParticipation p = eventParticipationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Participation not found: " + id));
        if (p.getStatus() != ParticipationStatus.REGISTERED) {
            throw new RuntimeException("Only REGISTERED participations can be marked as attended");
        }
        p.setStatus(ParticipationStatus.ATTENDED);
        p.setQrUsed(true);
        return eventParticipationRepository.save(p);
    }

    @Override
    public Page<EventParticipation> afficherParticipationsPaged(int page, int size, String search, String status, String category){
            Pageable pageable = PageRequest.of(page, size, Sort.by("registeredAt").descending());
            return eventParticipationRepository.findByFilters(search, status, category, pageable);
    }
}