package com.beforeitgoes.backend.Controllers.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import com.beforeitgoes.backend.Repositories.Events.EventParticipationRepository;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

@RestController
@AllArgsConstructor
@RequestMapping("/checkin")
public class CheckInController {

    private final EventParticipationRepository participationRepository;

    @GetMapping
    public ResponseEntity<Map<String, Object>> checkIn(
            @RequestParam String token,
            @RequestParam double lat,
            @RequestParam double lng) {

        Optional<EventParticipation> opt = participationRepository.findByQrToken(token);

        // 1. Token not found
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "reason", "Invalid QR code."));
        }

        EventParticipation p = opt.get();

        // 2. Already used
        if (Boolean.TRUE.equals(p.getQrUsed())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "reason", "This QR code has already been scanned."));
        }

        // 3. Already attended or canceled
        if (p.getStatus() != ParticipationStatus.REGISTERED) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "reason", "Participation is not in REGISTERED status."));
        }

        // 4. Time check — must be during the event
        LocalDateTime now = LocalDateTime.now();
        if (now.isBefore(p.getEvent().getStartDate())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "reason", "Event has not started yet."));
        }
        if (now.isAfter(p.getEvent().getEndDate())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "reason", "Event has already ended."));
        }

        // 5. GPS check — must be within 500 meters of event location
        if (p.getEvent().getLatitude() != null && p.getEvent().getLongitude() != null) {
            double distance = haversine(lat, lng,
                    p.getEvent().getLatitude(), p.getEvent().getLongitude());
            if (distance > 500) {
                return ResponseEntity.badRequest()
                        .body(Map.of("success", false,
                                "reason", String.format("Too far from event location (%.0fm away, must be within 500m).", distance)));
            }
        }

        // All checks passed — mark as ATTENDED
        p.setStatus(ParticipationStatus.ATTENDED);
        p.setQrUsed(true);
        participationRepository.save(p);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "participantName", p.getUser().getFullName(),
                "eventTitle", p.getEvent().getTitle(),
                "eventLocation", p.getEvent().getLocationLabel() != null
                        ? p.getEvent().getLocationLabel()
                        : p.getEvent().getLocation()
        ));
    }

    // Haversine formula — returns distance in meters
    private double haversine(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371000; // Earth radius in meters
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}