package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Services.Events.Implement.EventServicesImpl;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/Event")
public class EventRestController {

    private final EventServicesImpl eventService;

    @PostMapping("/addEvent")
    Event addEvent(@RequestBody Event event) {
        return eventService.ajouterEvent(event);
    }

    @GetMapping("/getEvents")
    List<Event> getEvents() {
        return eventService.afficherEvents();
    }

    @GetMapping("/getEventById/{idE}")
    Event getEventById(@PathVariable("idE") long id) {
        return eventService.afficherEventSelonId(id);
    }

    @PutMapping("/updateEvent")
    Event updateEvent(@RequestBody Event event) {
        return eventService.modifierEvent(event);
    }

    @DeleteMapping("/deleteEventById/{idE}")
    void deleteEventById(@PathVariable("idE") long id) {
        eventService.supprimerEvent(id);
    }

    @PutMapping("/cancelEvent/{idE}")
    Event cancelEvent(@PathVariable("idE") long id) {
        return eventService.annulerEvent(id);
    }
}