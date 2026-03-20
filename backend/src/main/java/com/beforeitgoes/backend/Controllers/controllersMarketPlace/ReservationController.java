package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.ReservationService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationUpdateDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    // POST /reservations — CLIENT crée
    @PostMapping
    public ResponseEntity<ReservationResponseDTO> createReservation(
            @RequestBody @Valid ReservationRequestDTO dto,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationService.createReservation(dto, currentUser.getUsername()));
    }

    // GET /reservations — Toutes
    @GetMapping
    public ResponseEntity<List<ReservationResponseDTO>> getAllReservations() {
        return ResponseEntity.ok(reservationService.getAllReservations());
    }

    // GET /reservations/my-reservations — CLIENT
    @GetMapping("/my-reservations")
    public ResponseEntity<List<ReservationResponseDTO>> getMyReservations(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.getMyReservations(currentUser.getUsername()));
    }

    // GET /reservations/vendor-reservations — VENDOR
    @GetMapping("/vendor-reservations")
    public ResponseEntity<List<ReservationResponseDTO>> getReservationsForVendor(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.getReservationsForVendor(currentUser.getUsername()));
    }

    // GET /reservations/{id}
    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponseDTO> getReservationById(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.getReservationById(id));
    }

    // ✅ PUT /reservations/{id} — CLIENT propriétaire uniquement
    @PutMapping("/{id}")
    public ResponseEntity<ReservationResponseDTO> updateReservation(
            @PathVariable Long id,
            @RequestBody @Valid ReservationUpdateDTO dto,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.updateReservation(id, dto, currentUser.getUsername()));
    }

    // ✅ DELETE /reservations/{id} — CLIENT propriétaire uniquement
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        reservationService.deleteReservation(id, currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }

    // PUT /reservations/{id}/confirm — VENDOR
    @PutMapping("/{id}/confirm")
    public ResponseEntity<ReservationResponseDTO> confirmReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.confirmReservation(id, currentUser.getUsername()));
    }

    // PUT /reservations/{id}/cancel — CLIENT ou VENDOR
    @PutMapping("/{id}/cancel")
    public ResponseEntity<ReservationResponseDTO> cancelReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.cancelReservation(id, currentUser.getUsername()));
    }

    // PUT /reservations/{id}/collect — VENDOR
    @PutMapping("/{id}/collect")
    public ResponseEntity<ReservationResponseDTO> collectReservation(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(
                reservationService.collectReservation(id, currentUser.getUsername()));
    }
}