package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.AdminOfferStatsService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.AdminOfferStatsDTO.*;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/offers/stats")
@RequiredArgsConstructor
public class AdminOfferStatsController {

    private final AdminOfferStatsService statsService;
    private final UserRepository         userRepository;

    // ──────────────────────────────────────────────
    // 1. KPI OVERVIEW
    // GET /api/admin/offers/stats/overview
    // ──────────────────────────────────────────────

    @GetMapping("/overview")
    public ResponseEntity<OverviewDTO> getOverview(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getOverview());
    }

    // ──────────────────────────────────────────────
    // 2. OFFERS BY STATUS — Donut Chart
    // GET /api/admin/offers/stats/by-status
    // ──────────────────────────────────────────────

    @GetMapping("/by-status")
    public ResponseEntity<List<StatusCountDTO>> getByStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getByStatus());
    }

    // ──────────────────────────────────────────────
    // 3. OFFERS CREATED PER DAY — Bar Chart 30 jours
    // GET /api/admin/offers/stats/daily
    // ──────────────────────────────────────────────

    @GetMapping("/daily")
    public ResponseEntity<List<DailyCountDTO>> getDailyCreated(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getDailyCreated());
    }

    // ──────────────────────────────────────────────
    // 4. OFFERS BY CATEGORY — Horizontal Bar Chart
    // GET /api/admin/offers/stats/by-category
    // ──────────────────────────────────────────────

    @GetMapping("/by-category")
    public ResponseEntity<List<CategoryCountDTO>> getByCategory(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getByCategory());
    }

    // ──────────────────────────────────────────────
    // 5. STATUS TIMELINE — Line Chart 12 mois
    // GET /api/admin/offers/stats/timeline
    // ──────────────────────────────────────────────

    @GetMapping("/timeline")
    public ResponseEntity<List<TimelinePointDTO>> getTimeline(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getTimeline());
    }

    // ──────────────────────────────────────────────
    // 6. PRICE BY CATEGORY — Bar Chart
    // GET /api/admin/offers/stats/price-by-category
    // ──────────────────────────────────────────────

    @GetMapping("/price-by-category")
    public ResponseEntity<List<PriceByCategoryDTO>> getPriceByCategory(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getPriceByCategory());
    }

    // ──────────────────────────────────────────────
    // 7. SOLD OUT RATE — Radial Bar Chart
    // GET /api/admin/offers/stats/soldout-rate
    // ──────────────────────────────────────────────

    @GetMapping("/soldout-rate")
    public ResponseEntity<SoldOutRateDTO> getSoldOutRate(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(statsService.getSoldOutRate());
    }

    // ──────────────────────────────────────────────
    // GUARD — ADMIN uniquement
    // ──────────────────────────────────────────────

    private void checkAdmin(CustomUserDetails currentUser) {
        User user = userRepository.findByEmailIgnoreCase(currentUser.getUsername())
                .orElseThrow(() -> new UnauthorizedRoleException("User not found."));

        if (user.getRole() != Role.ADMIN)
            throw new UnauthorizedRoleException(
                    "Access denied. Only ADMIN users can access dashboard statistics.");
    }
}