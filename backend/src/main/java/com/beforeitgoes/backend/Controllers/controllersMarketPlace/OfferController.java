package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferService;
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

import java.util.List;

@RestController
@RequestMapping("/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    // ✅ POST /offers → Créer une offre (VENDOR connecté uniquement)
    // vendorId extrait automatiquement du token JWT via @AuthenticationPrincipal
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> createOffer(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestPart("data") @Valid OfferRequestDTO requestDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        OfferResponseDTO response = offerService.createOffer(
                currentUser.getUsername(), requestDTO, image);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // GET /offers → Récupérer toutes les offres (public)
    @GetMapping
    public ResponseEntity<List<OfferResponseDTO>> getAllOffers() {
        return ResponseEntity.ok(offerService.getAllOffers());
    }

    // GET /offers/{id} → Récupérer une offre par id (public)
    @GetMapping("/{id}")
    public ResponseEntity<OfferResponseDTO> getOfferById(@PathVariable Long id) {
        return ResponseEntity.ok(offerService.getOfferById(id));
    }

    // ✅ PUT /offers/{id} → Mettre à jour (VENDOR propriétaire uniquement)
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> updateOffer(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestPart("data") @Valid OfferUpdateDTO updateDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        return ResponseEntity.ok(offerService.updateOffer(
                id, currentUser.getUsername(), updateDTO, image));
    }

    // ✅ DELETE /offers/{id} → Supprimer (VENDOR propriétaire uniquement)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOffer(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        offerService.deleteOffer(id, currentUser.getUsername());
        return ResponseEntity.noContent().build();
    }

    // ✅ GET /offers/my → Offres du vendor connecté uniquement
    @GetMapping("/my")
    public ResponseEntity<List<OfferResponseDTO>> getMyOffers(
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        return ResponseEntity.ok(offerService.getMyOffers(currentUser.getUsername()));
    }
}