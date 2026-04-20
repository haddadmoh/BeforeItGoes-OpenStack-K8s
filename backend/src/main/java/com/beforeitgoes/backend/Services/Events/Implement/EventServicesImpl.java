package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.Events.IEventServices;
import com.beforeitgoes.backend.dto.Events.EventRequestDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;

@Service
@AllArgsConstructor
public class EventServicesImpl implements IEventServices {

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private UserRepository userRepository;

    @Override
    public Event ajouterEvent(EventRequestDto dto, String username) {
        User organizer = userRepository.findByEmailIgnoreCase(username)
                .orElseThrow(() -> new RuntimeException("Organizer not found: " + username));

        Event event = Event.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .location(dto.getLocation())
                .latitude(dto.getLatitude())
                .longitude(dto.getLongitude())
                .locationLabel(dto.getLocationLabel())
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .category(dto.getCategory())
                .maxParticipants(dto.getMaxParticipants())
                .organizer(organizer)
                .build();

        return eventRepository.save(event);
    }

    @Override
    public List<Event> afficherEvents() {
        return eventRepository.findAll();
    }

    @Override
    public Event afficherEventSelonId(long id) {
        return eventRepository.findById(id).get();
    }

    @Override
    public Event modifierEvent(Event incoming) {
        Event existing = eventRepository.findById(incoming.getId())
                .orElseThrow(() -> new RuntimeException("Event not found: " + incoming.getId()));

        // Only update editable fields — organizer, status, createdAt, availableSpots are preserved
        existing.setTitle(incoming.getTitle());
        existing.setDescription(incoming.getDescription());
        existing.setLocation(incoming.getLocation());
        existing.setLatitude(incoming.getLatitude());
        existing.setLongitude(incoming.getLongitude());
        existing.setLocationLabel(incoming.getLocationLabel());
        existing.setStartDate(incoming.getStartDate());
        existing.setEndDate(incoming.getEndDate());
        existing.setCategory(incoming.getCategory());

        // Only update maxParticipants if it changed, and adjust availableSpots accordingly
        if (incoming.getMaxParticipants() != null &&
                !incoming.getMaxParticipants().equals(existing.getMaxParticipants())) {

            int oldMax      = existing.getMaxParticipants() != null ? existing.getMaxParticipants() : 0;
            int oldSpots    = existing.getAvailableSpots()  != null ? existing.getAvailableSpots()  : 0;
            int registered  = oldMax - oldSpots;
            int newSpots    = incoming.getMaxParticipants() - registered;

            existing.setMaxParticipants(incoming.getMaxParticipants());
            existing.setAvailableSpots(Math.max(newSpots, 0));

            // Re-evaluate FULL status
            if (newSpots <= 0 && existing.getStatus() != EventStatus.CANCELLED
                    && existing.getStatus() != EventStatus.FINISHED) {
                existing.setStatus(EventStatus.FULL);
            } else if (newSpots > 0 && existing.getStatus() == EventStatus.FULL) {
                existing.setStatus(EventStatus.UPCOMING);
            }
        }

        return eventRepository.save(existing);
    }

    @Override
    public void supprimerEvent(long id) {
        eventRepository.deleteById(id);
    }

    @Override
    public Event annulerEvent(long id) {
        Event event = eventRepository.findById(id).get();
        event.setStatus(EventStatus.CANCELLED);
        return eventRepository.save(event);
    }

    @Override
    public Page<Event> afficherEventsPaged(int page, int size, String search, String status, String category) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return eventRepository.findByFilters(search, status, category, pageable);
    }
}
