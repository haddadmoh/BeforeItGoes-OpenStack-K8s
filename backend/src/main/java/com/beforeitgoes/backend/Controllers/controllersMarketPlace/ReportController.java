package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.ReportService;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    // ── POST /api/reviews/{reviewId}/report ───────────────
    @PostMapping("/reviews/{reviewId}/report")
    public ResponseEntity<ReportService.ReportResponseDTO> reportReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId,
            @RequestBody ReportService.ReportRequestDTO dto) {

        return ResponseEntity.ok(
                reportService.reportReview(currentUser.getUsername(), reviewId, dto));
    }

    // ── GET /api/reviews/{reviewId}/report/me ────────────
    // Vérifier si l'user a déjà signalé cette review
    @GetMapping("/reviews/{reviewId}/report/me")
    public ResponseEntity<Boolean> hasUserReported(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long reviewId) {

        return ResponseEntity.ok(
                reportService.hasUserReported(currentUser.getUsername(), reviewId));
    }
}