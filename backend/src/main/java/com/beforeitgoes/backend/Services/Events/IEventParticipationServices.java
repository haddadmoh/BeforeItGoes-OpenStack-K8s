package com.beforeitgoes.backend.Services.Events;

import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import java.util.List;

public interface IEventParticipationServices {
    EventParticipation ajouterParticipation(EventParticipation participation);
    List<EventParticipation> afficherParticipations();
    EventParticipation afficherParticipationSelonId(long id);
    EventParticipation modifierParticipation(EventParticipation participation);
    void supprimerParticipation(long id);
    EventParticipation annulerParticipation(long id);
}
