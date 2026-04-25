package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.FavoriteService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.FavoriteResponseDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/favorites")
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService favoriteService;

    // ── POST /favorites/{offerId} ─────────────────────────
    @PostMapping("/{offerId}")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<FavoriteResponseDTO> addToFavorites(
            @PathVariable Long offerId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        FavoriteResponseDTO response = favoriteService
                .addToFavorites(offerId, userDetails.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // ── DELETE /favorites/{offerId} ───────────────────────
    @DeleteMapping("/{offerId}")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Void> removeFromFavorites(
            @PathVariable Long offerId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        favoriteService.removeFromFavorites(offerId, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    // ── GET /favorites ────────────────────────────────────
    @GetMapping
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<FavoriteResponseDTO>> getMyFavorites(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<FavoriteResponseDTO> favorites = favoriteService
                .getMyFavorites(userDetails.getUsername());
        return ResponseEntity.ok(favorites);
    }

    // ── GET /favorites/{offerId}/check ────────────────────
    @GetMapping("/{offerId}/check")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<Boolean> isFavorite(
            @PathVariable Long offerId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        boolean result = favoriteService
                .isFavorite(offerId, userDetails.getUsername());
        return ResponseEntity.ok(result);
    }
}