package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Services.Events.Implement.EventServicesImpl;
import com.beforeitgoes.backend.Services.Events.Implement.GeminiService;
import com.beforeitgoes.backend.dto.Events.EventRequestDto;
import com.beforeitgoes.backend.dto.Events.EventResponseDto;
import com.beforeitgoes.backend.dto.Events.GenerateDescriptionRequest;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/Event")
public class EventRestController {

    private final EventServicesImpl eventService;
    private final GeminiService geminiService;

    @PostMapping("/addEvent")
    public EventResponseDto addEvent(@RequestBody EventRequestDto dto,
                                     @AuthenticationPrincipal UserDetails userDetails) {
        Event event = eventService.ajouterEvent(dto, userDetails.getUsername());
        return new EventResponseDto(event);
    }

    @GetMapping("/getEvents")
    public List<EventResponseDto> getEvents() {
        return eventService.afficherEvents()
                .stream()
                .map(EventResponseDto::new)
                .toList();
    }

    @GetMapping("/getEventById/{idE}")
    public EventResponseDto getEventById(@PathVariable("idE") long id) {
        return new EventResponseDto(eventService.afficherEventSelonId(id));
    }

    @PutMapping("/updateEvent")
    public EventResponseDto updateEvent(@RequestBody Event event) {
        return new EventResponseDto(eventService.modifierEvent(event));
    }

    @DeleteMapping("/deleteEventById/{idE}")
    public void deleteEventById(@PathVariable("idE") long id) {
        eventService.supprimerEvent(id);
    }

    @PutMapping("/cancelEvent/{idE}")
    public EventResponseDto cancelEvent(@PathVariable("idE") long id) {
        return new EventResponseDto(eventService.annulerEvent(id));
    }

    @GetMapping("/getEventsPaged")
    public Page<EventResponseDto> getEventsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "") String category) {
        return eventService.afficherEventsPaged(page, size, search, status, category)
                .map(EventResponseDto::new);
    }

    @PostMapping(value = "/generateDescription", produces = MediaType.TEXT_PLAIN_VALUE)
    public Flux<String> generateDescription(@Valid @RequestBody GenerateDescriptionRequest req) {
        return geminiService.generateDescription(
                req.getTitle(),
                req.getCategory(),
                req.getNotes(),
                req.getLanguage()
        );
    }
}