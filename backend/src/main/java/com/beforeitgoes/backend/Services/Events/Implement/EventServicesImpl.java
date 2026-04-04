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
import org.springframework.stereotype.Service;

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
    public Event modifierEvent(Event event) {
        return eventRepository.save(event);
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
}
