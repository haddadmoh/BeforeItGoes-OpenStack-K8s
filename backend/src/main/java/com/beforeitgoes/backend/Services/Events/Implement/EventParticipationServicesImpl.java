package com.beforeitgoes.backend.Services.Events.Implement;

import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import com.beforeitgoes.backend.Repositories.Events.EventParticipationRepository;
import com.beforeitgoes.backend.Services.Events.IEventParticipationServices;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@AllArgsConstructor
public class EventParticipationServicesImpl implements IEventParticipationServices {

    @Autowired
    private final EventParticipationRepository eventParticipationRepository;

    @Override
    public EventParticipation ajouterParticipation(EventParticipation participation) {
        return eventParticipationRepository.save(participation);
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
        return eventParticipationRepository.save(participation);
    }

    @Override
    public void supprimerParticipation(long id) {
        eventParticipationRepository.deleteById(id);
    }
}
