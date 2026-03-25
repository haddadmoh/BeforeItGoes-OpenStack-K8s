package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferItemService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferItemRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferItemResponseDTO;
import com.beforeitgoes.backend.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
public class OfferItemController {

    private final OfferItemService offerItemService;

    // ── POST /api/offers/{offerId}/items ──────────────────
    // VENDOR — ajouter un item à une offre
    @PostMapping("/api/offers/{offerId}/items")
    public ResponseEntity<OfferItemResponseDTO> addItem(
            @PathVariable Long offerId,
            @Valid @RequestBody OfferItemRequestDTO dto,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        log.info("📦 Adding item to offer #{} by {}", offerId, currentUser.getUsername());
        OfferItemResponseDTO response = offerItemService.addItem(
                offerId, dto, currentUser.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // ── GET /api/offers/{offerId}/items ───────────────────
    // Récupérer tous les items d'une offre
    @GetMapping("/api/offers/{offerId}/items")
    public ResponseEntity<List<OfferItemResponseDTO>> getItemsByOffer(
            @PathVariable Long offerId) {

        return ResponseEntity.ok(offerItemService.getItemsByOffer(offerId));
    }

    // ── PUT /api/offer-items/{itemId} ─────────────────────
    // VENDOR — modifier un item
    @PutMapping("/api/offer-items/{itemId}")
    public ResponseEntity<OfferItemResponseDTO> updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody OfferItemRequestDTO dto,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        log.info("✏️ Updating item #{} by {}", itemId, currentUser.getUsername());
        return ResponseEntity.ok(
                offerItemService.updateItem(itemId, dto, currentUser.getUsername()));
    }

    // ── DELETE /api/offer-items/{itemId} ──────────────────
    // VENDOR — supprimer un item
    @DeleteMapping("/api/offer-items/{itemId}")
    public ResponseEntity<Void> deleteItem(
            @PathVariable Long itemId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        log.info("🗑️ Deleting item #{} by {}", itemId, currentUser.getUsername());
        offerItemService.deleteItem(itemId, currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }
}