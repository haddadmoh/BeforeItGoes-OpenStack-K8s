package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Services.Events.IEventServices;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@AllArgsConstructor
public class EventServicesImpl implements IEventServices {

    @Autowired
    private EventRepository eventRepository;

    @Override
    public Event ajouterEvent(Event event) {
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
