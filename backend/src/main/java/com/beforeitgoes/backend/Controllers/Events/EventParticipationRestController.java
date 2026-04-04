package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import com.beforeitgoes.backend.Services.Events.Implement.EventParticipationServicesImpl;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/EventParticipation")
public class EventParticipationRestController {

    private final EventParticipationServicesImpl eventParticipationService;

    @PostMapping("/addParticipation")
    EventParticipation addParticipation(@RequestBody EventParticipation participation) {
        return eventParticipationService.ajouterParticipation(participation);
    }

    @GetMapping("/getParticipations")
    List<EventParticipation> getParticipations() {
        return eventParticipationService.afficherParticipations();
    }

    @GetMapping("/getParticipationById/{idP}")
    EventParticipation getParticipationById(@PathVariable("idP") long id) {
        return eventParticipationService.afficherParticipationSelonId(id);
    }

    @PutMapping("/updateParticipation")
    EventParticipation updateParticipation(@RequestBody EventParticipation participation) {
        return eventParticipationService.modifierParticipation(participation);
    }

    @DeleteMapping("/deleteParticipationById/{idP}")
    void deleteParticipationById(@PathVariable("idP") long id) {
        eventParticipationService.supprimerParticipation(id);
    }

    @PutMapping("/cancelParticipation/{idP}")
    EventParticipation cancelParticipation(@PathVariable("idP") long id) {
        return eventParticipationService.annulerParticipation(id);
    }
}