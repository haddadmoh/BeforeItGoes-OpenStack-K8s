package com.beforeitgoes.backend.Services.Events;

import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.dto.Events.EventRequestDto;
import org.springframework.data.domain.Page;


import java.util.List;

public interface IEventServices {
    Event ajouterEvent(EventRequestDto dto, String username);
    List<Event> afficherEvents();
    Event afficherEventSelonId(long id);
    Event modifierEvent(Event event);
    void supprimerEvent(long id);
    Event annulerEvent(long id);
    Page<Event> afficherEventsPaged(int page, int size, String search, String status, String category);
}
