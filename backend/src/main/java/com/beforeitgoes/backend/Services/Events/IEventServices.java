package com.beforeitgoes.backend.Services.Events;

import com.beforeitgoes.backend.Entities.Events.Event;

import java.util.List;

public interface IEventServices {
    Event ajouterEvent(Event event);
    List<Event> afficherEvents();
    Event afficherEventSelonId(long id);
    Event modifierEvent(Event event);
    void supprimerEvent(long id);
    Event annulerEvent(long id);
}
