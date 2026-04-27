package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferPageResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferUpdateDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/marketplace/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    // ── POST /offers — VENDOR crée une offre ──────────────
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> createOffer(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestPart("data") @Valid OfferRequestDTO requestDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(offerService.createOffer(
                        currentUser.getUsername(), requestDTO, image));
    }

    // ── ✅ GET /offers — paginé + search + filter (CLIENT) ─
    // Exemples :
    //   GET /offers
    //   GET /offers?page=0&size=9
    //   GET /offers?search=bread
    //   GET /offers?status=ACTIVE
    //   GET /offers?search=bread&status=ACTIVE&page=0&size=9
    @GetMapping
    public ResponseEntity<OfferPageResponseDTO> getAllOffers(
            @RequestParam(required = false)              String     search,
            @RequestParam(required = false)              OfferStatus status,
            @RequestParam(defaultValue = "0")            int        page,
            @RequestParam(defaultValue = "9")            int        size) {

        return ResponseEntity.ok(
                offerService.getAllOffers(search, status, page, size));
    }

    // ── GET /offers/{id} — public ─────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<OfferResponseDTO> getOfferById(@PathVariable Long id) {
        return ResponseEntity.ok(offerService.getOfferById(id));
    }

    // ── ✅ GET /offers/my — VENDOR, paginé + search + filter
    // Exemples :
    //   GET /offers/my
    //   GET /offers/my?search=pain&page=0&size=9
    //   GET /offers/my?status=SOLD_OUT
    @GetMapping("/my")
    public ResponseEntity<OfferPageResponseDTO> getMyOffers(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(required = false)   String      search,
            @RequestParam(required = false)   OfferStatus status,
            @RequestParam(defaultValue = "0") int         page,
            @RequestParam(defaultValue = "9") int         size) {

        return ResponseEntity.ok(
                offerService.getMyOffers(
                        currentUser.getUsername(), search, status, page, size));
    }

    // ── PUT /offers/{id} — VENDOR propriétaire ────────────
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> updateOffer(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestPart("data") @Valid OfferUpdateDTO updateDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        return ResponseEntity.ok(offerService.updateOffer(
                id, currentUser.getUsername(), updateDTO, image));
    }

    // ── DELETE /offers/{id} — VENDOR propriétaire ─────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOffer(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        offerService.deleteOffer(id, currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }
}
