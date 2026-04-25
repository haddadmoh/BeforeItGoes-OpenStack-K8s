package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.ReservationStatus;
import com.beforeitgoes.backend.Services.servicesMarketPlace.ReservationService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationPageResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationUpdateDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reservations")
@Slf4j
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    // ── POST /reservations — CLIENT crée ──────────────────
    @PostMapping
    public ResponseEntity<ReservationResponseDTO> createReservation(
            @RequestBody @Valid ReservationRequestDTO dto,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationService.createReservation(dto, currentUser.getUsername()));
    }

    // ── GET /reservations — Toutes (admin) ────────────────
    @GetMapping
    public ResponseEntity<List<ReservationResponseDTO>> getAllReservations() {
        try {
            return ResponseEntity.ok(reservationService.getAllReservations());
        } catch (Exception e) {
            log.error("Error loading reservations", e);
            throw new RuntimeException("Failed to load reservations", e);
        }
    }

    // ── GET /reservations/{id} — CLIENT propriétaire uniquement ──
    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponseDTO> getReservationById(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.getReservationById(id, currentUser.getUsername()));
    }

    // ── ✅ GET /reservations/my-reservations — CLIENT paginé
    // Exemples :
    //   GET /reservations/my-reservations
    //   GET /reservations/my-reservations?page=0&size=9
    //   GET /reservations/my-reservations?search=pain
    //   GET /reservations/my-reservations?status=PENDING
    //   GET /reservations/my-reservations?search=pain&status=CONFIRMED&page=0&size=9
    @GetMapping("/my-reservations")
    public ResponseEntity<ReservationPageResponseDTO> getMyReservations(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(required = false)              String            search,
            @RequestParam(required = false)              ReservationStatus status,
            @RequestParam(defaultValue = "0")            int               page,
            @RequestParam(defaultValue = "9")            int               size) {
        try {
            return ResponseEntity.ok(
                    reservationService.getMyReservations(
                            currentUser.getUsername(), search, status, page, size));
        } catch (Exception e) {
            log.error("Error loading reservations for client {}", currentUser.getUsername(), e);
            throw new RuntimeException("Failed to load reservations", e);
        }
    }

    // ── ✅ GET /reservations/vendor-reservations — VENDOR paginé
    // Exemples :
    //   GET /reservations/vendor-reservations
    //   GET /reservations/vendor-reservations?search=john
    //   GET /reservations/vendor-reservations?status=CONFIRMED
    //   GET /reservations/vendor-reservations?search=bread&status=PENDING&page=1&size=9
    @GetMapping("/vendor-reservations")
    public ResponseEntity<ReservationPageResponseDTO> getReservationsForVendor(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(required = false)   String            search,
            @RequestParam(required = false)   ReservationStatus status,
            @RequestParam(defaultValue = "0") int               page,
            @RequestParam(defaultValue = "9") int               size) {
        try {
            return ResponseEntity.ok(
                    reservationService.getReservationsForVendor(
                            currentUser.getUsername(), search, status, page, size));
        } catch (Exception e) {
            log.error("Error loading reservations for vendor {}", currentUser.getUsername(), e);
            throw new RuntimeException("Failed to load reservations", e);
        }
    }

    // ── ✅ PUT /reservations/{id} — CLIENT propriétaire ───
    @PutMapping("/{id}")
    public ResponseEntity<ReservationResponseDTO> updateReservation(
            @PathVariable Long id,
            @RequestBody @Valid ReservationUpdateDTO dto,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.updateReservation(id, dto, currentUser.getUsername()));
    }

    // ── ✅ DELETE /reservations/{id} — CLIENT propriétaire
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        reservationService.deleteReservation(id, currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }

    // ── PUT /reservations/{id}/confirm — VENDOR ───────────
    @PutMapping("/{id}/confirm")
    public ResponseEntity<ReservationResponseDTO> confirmReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.confirmReservation(id, currentUser.getUsername()));
    }

    // ── PUT /reservations/{id}/cancel — CLIENT ou VENDOR ──
    @PutMapping("/{id}/cancel")
    public ResponseEntity<ReservationResponseDTO> cancelReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.cancelReservation(id, currentUser.getUsername()));
    }

    // ── PUT /reservations/{id}/collect — VENDOR ───────────
    @PutMapping("/{id}/collect")
    public ResponseEntity<ReservationResponseDTO> collectReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.collectReservation(id, currentUser.getUsername()));
    }
}
