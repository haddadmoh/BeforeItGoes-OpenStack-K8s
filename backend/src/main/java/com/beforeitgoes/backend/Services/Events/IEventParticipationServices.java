package com.beforeitgoes.backend.Services.Events;

import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Optional;

public interface IEventParticipationServices {
    EventParticipation ajouterParticipation(long eventId, String username);
    List<EventParticipation> afficherParticipations();
    List<EventParticipation> afficherParticipationsParUtilisateur(String username);
    EventParticipation afficherParticipationSelonId(long id);
    EventParticipation modifierParticipation(EventParticipation participation);
    void supprimerParticipation(long id);
    EventParticipation annulerParticipation(long id);
    Optional<EventParticipation> findByUsernameAndEvent(String username, long eventId);
    EventParticipation marquerAssiste(long id);
    Page<EventParticipation> afficherParticipationsPaged(
            int page, int size, String search, String status, String category);
}