package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Services.Events.Implement.EventServicesImpl;
import com.beforeitgoes.backend.dto.Events.EventRequestDto;
import lombok.AllArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/Event")
public class EventRestController {

    private final EventServicesImpl eventService;

    @PostMapping("/addEvent")
    Event addEvent(@RequestBody EventRequestDto dto,
                   @AuthenticationPrincipal UserDetails userDetails) {
        return eventService.ajouterEvent(dto, userDetails.getUsername());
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