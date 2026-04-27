package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.DonationStatsService;
import com.beforeitgoes.backend.dto.dtoReclamations.DonationStatsDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/donations/stats")
@RequiredArgsConstructor
public class DonationStatsController {

    private final DonationStatsService statsService;

    @GetMapping
    public ResponseEntity<DonationStatsDto> getStats() {
        return ResponseEntity.ok(statsService.getStats());
    }
}