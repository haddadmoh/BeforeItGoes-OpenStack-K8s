package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.VendorAnalyticsService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.VendorAnalyticsDTO.*;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/vendors")
@RequiredArgsConstructor
public class VendorAnalyticsController {

    private final VendorAnalyticsService vendorAnalyticsService;
    private final UserRepository         userRepository;


    // ── POST /api/admin/vendors/update-badges ─────────────
    @PostMapping("/update-badges")
    public ResponseEntity<BadgeUpdateResultDTO> updateBadges(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);   // ✅ JWT ADMIN — comme /top
        return ResponseEntity.ok(vendorAnalyticsService.updateBadges());
    }

    // ──────────────────────────────────────────────
    // GET /api/admin/vendors/top
    // Dashboard — sécurisé JWT ADMIN
    // ──────────────────────────────────────────────

    @GetMapping("/top")
    public ResponseEntity<List<VendorStatsDTO>> getTopVendors(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        checkAdmin(currentUser);
        return ResponseEntity.ok(vendorAnalyticsService.getTopVendors());
    }


    // ──────────────────────────────────────────────
    // GUARD — ADMIN uniquement
    // ──────────────────────────────────────────────

    private void checkAdmin(CustomUserDetails currentUser) {
        User user = userRepository.findByEmailIgnoreCase(currentUser.getUsername())
                .orElseThrow(() -> new UnauthorizedRoleException("User not found."));

        if (user.getRole() != Role.ADMIN)
            throw new UnauthorizedRoleException(
                    "Access denied. Only ADMIN users can access vendor analytics.");
    }
}