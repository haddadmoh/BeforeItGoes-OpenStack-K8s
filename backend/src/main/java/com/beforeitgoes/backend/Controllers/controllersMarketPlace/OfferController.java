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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    // ✅ Clé API pour les endpoints n8n automation
    @Value("${n8n.api.key:beforeitgoes-n8n-secret-2026}")
    private String n8nApiKey;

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

    // ── GET /offers — CLIENT voit ACTIVE, VENDOR voit tout ─
    @GetMapping
    public ResponseEntity<OfferPageResponseDTO> getAllOffers(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false)   String      search,
            @RequestParam(required = false)   OfferStatus status,
            @RequestParam(defaultValue = "0") int         page,
            @RequestParam(defaultValue = "9") int         size) {

        return ResponseEntity.ok(
                offerService.getAllOffers(search, status, page, size,
                        userDetails.getUsername()));
    }

    // ── GET /offers/{id} ──────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<OfferResponseDTO> getOfferById(@PathVariable Long id) {
        return ResponseEntity.ok(offerService.getOfferById(id));
    }

    // ── GET /offers/my — VENDOR ───────────────────────────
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

    // ── PUT /offers/{id} — VENDOR ─────────────────────────
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> updateOffer(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestPart("data") @Valid OfferUpdateDTO updateDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        return ResponseEntity.ok(offerService.updateOffer(
                id, currentUser.getUsername(), updateDTO, image));
    }

    // ── DELETE /offers/{id} — VENDOR ──────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOffer(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        offerService.deleteOffer(id, currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }

    // ══════════════════════════════════════════════════════
    // ✅ ENDPOINTS N8N AUTOMATION — Lifecycle management
    //    Sécurisés par X-API-Key (pas de JWT)
    // ══════════════════════════════════════════════════════

    // ── POST /offers/archive-expired ──────────────────────
    // Appelé par n8n chaque jour à 01h00
    // EXPIRED → ARCHIVED
    @PostMapping("/archive-expired")
    public ResponseEntity<?> archiveExpiredOffers(
            @RequestHeader(value = "X-API-Key", required = false) String apiKey) {

        // ✅ Vérifier la clé API
        if (apiKey == null || !n8nApiKey.equals(apiKey)) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "error",   "Unauthorized",
                            "message", "Invalid or missing X-API-Key header"
                    ));
        }

        OfferService.ArchiveResultDTO result = offerService.archiveExpiredOffers();
        return ResponseEntity.ok(result);
    }

    // ── DELETE /offers/delete-old-archived ────────────────
    // Appelé par n8n après archivage
    // Supprime les offres ARCHIVED depuis > 7 jours
    @DeleteMapping("/delete-old-archived")
    public ResponseEntity<?> deleteOldArchivedOffers(
            @RequestHeader(value = "X-API-Key", required = false) String apiKey) {

        // ✅ Vérifier la clé API
        if (apiKey == null || !n8nApiKey.equals(apiKey)) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "error",   "Unauthorized",
                            "message", "Invalid or missing X-API-Key header"
                    ));
        }

        OfferService.DeleteResultDTO result = offerService.deleteOldArchivedOffers();
        return ResponseEntity.ok(result);
    }
}