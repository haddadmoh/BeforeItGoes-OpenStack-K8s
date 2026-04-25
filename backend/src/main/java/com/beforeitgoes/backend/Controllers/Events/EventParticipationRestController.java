package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import com.beforeitgoes.backend.Services.Events.Implement.EventParticipationServicesImpl;
import com.beforeitgoes.backend.dto.Events.ParticipationResponseDto;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@AllArgsConstructor
@RequestMapping("/EventParticipation")
public class EventParticipationRestController {

    private final EventParticipationServicesImpl eventParticipationService;

    // ── Client endpoints (JWT-based) ──────────────────────

    // Register current user to an event
    @PostMapping("/register/{eventId}")
    public ParticipationResponseDto register(
            @PathVariable long eventId,
            @AuthenticationPrincipal UserDetails userDetails) {
        EventParticipation p = eventParticipationService.ajouterParticipation(eventId, userDetails.getUsername());
        return new ParticipationResponseDto(p);
    }

    // Get current user's participations
    @GetMapping("/myParticipations")
    public List<ParticipationResponseDto> getMyParticipations(
            @AuthenticationPrincipal UserDetails userDetails) {
        // Resolve userId from username via service
        return eventParticipationService
                .afficherParticipationsParUtilisateur(userDetails.getUsername())
                .stream()
                .map(ParticipationResponseDto::new)
                .toList();
    }

    // Check if current user is registered to a specific event
    @GetMapping("/checkRegistration/{eventId}")
    public Map<String, Object> checkRegistration(
            @PathVariable long eventId,
            @AuthenticationPrincipal UserDetails userDetails) {
        var participation = eventParticipationService
                .findByUsernameAndEvent(userDetails.getUsername(), eventId);
        boolean registered = participation
                .filter(p -> p.getStatus().name().equals("REGISTERED"))
                .isPresent();
        Long participationId = participation.map(p -> p.getId()).orElse(null);
        return Map.of("registered", registered, "participationId", participationId != null ? participationId : -1);
    }

    // Cancel current user's participation
    @PutMapping("/cancelParticipation/{idP}")
    public ParticipationResponseDto cancelParticipation(@PathVariable("idP") long id) {
        return new ParticipationResponseDto(eventParticipationService.annulerParticipation(id));
    }

    // ── Admin endpoints ───────────────────────────────────

    @GetMapping("/getParticipations")
    public List<ParticipationResponseDto> getParticipations() {
        return eventParticipationService.afficherParticipations()
                .stream().map(ParticipationResponseDto::new).toList();
    }

    @GetMapping("/getParticipationById/{idP}")
    public ParticipationResponseDto getParticipationById(@PathVariable("idP") long id) {
        return new ParticipationResponseDto(eventParticipationService.afficherParticipationSelonId(id));
    }

    @DeleteMapping("/deleteParticipationById/{idP}")
    public void deleteParticipationById(@PathVariable("idP") long id) {
        eventParticipationService.supprimerParticipation(id);
    }

    @PutMapping("/markAttended/{idP}")
    public ParticipationResponseDto markAttended(@PathVariable("idP") long id) {
        return new ParticipationResponseDto(
                eventParticipationService.marquerAssiste(id)
        );
    }

    @GetMapping("/getParticipationsPaged")
    public Page<ParticipationResponseDto> getParticipationsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "") String category) {
        return eventParticipationService
                .afficherParticipationsPaged(page, size, search, status, category)
                .map(ParticipationResponseDto::new);
    }

    @GetMapping("/exportIcal/{idP}")
    public ResponseEntity<String> exportIcal(@PathVariable("idP") long id) {
        EventParticipation p = eventParticipationService.afficherParticipationSelonId(id);

        String ics = "BEGIN:VCALENDAR\r\n" +
                "VERSION:2.0\r\n" +
                "PRODID:-//BeforeItGoes//EN\r\n" +
                "BEGIN:VEVENT\r\n" +
                "UID:" + p.getId() + "@beforeitgoes\r\n" +
                "SUMMARY:" + p.getEvent().getTitle() + "\r\n" +
                "DESCRIPTION:" + (p.getEvent().getDescription() != null ? p.getEvent().getDescription().replace("\n", "\\n") : "") + "\r\n" +
                "LOCATION:" + (p.getEvent().getLocationLabel() != null ? p.getEvent().getLocationLabel() : p.getEvent().getLocation()) + "\r\n" +
                "DTSTART:" + formatDate(p.getEvent().getStartDate()) + "\r\n" +
                "DTEND:" + formatDate(p.getEvent().getEndDate()) + "\r\n" +
                "STATUS:CONFIRMED\r\n" +
                "BEGIN:VALARM\r\n" +
                "TRIGGER:-PT1H\r\n" +
                "ACTION:DISPLAY\r\n" +
                "DESCRIPTION:Reminder: " + p.getEvent().getTitle() + " starts in 1 hour\r\n" +
                "END:VALARM\r\n" +
                "END:VEVENT\r\n" +
                "END:VCALENDAR";

        return ResponseEntity.ok()
                .header("Content-Type", "text/calendar; charset=utf-8")
                .header("Content-Disposition", "attachment; filename=\"" +
                        p.getEvent().getTitle().replaceAll("[^a-zA-Z0-9]", "-") + ".ics\"")
                .body(ics);
    }

    private String formatDate(java.time.LocalDateTime dt) {
        return dt.format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss"));
    }
}