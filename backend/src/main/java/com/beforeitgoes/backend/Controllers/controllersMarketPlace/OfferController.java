package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferUpdateDTO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    // POST /offers/{vendorId} → Créer une offre
    @PostMapping(value = "/{vendorId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> createOffer(
            @PathVariable Long vendorId,
            @RequestPart("data") @Valid OfferRequestDTO requestDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        OfferResponseDTO response = offerService.createOffer(vendorId, requestDTO, image);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // GET /offers → Récupérer toutes les offres
    @GetMapping
    public ResponseEntity<List<OfferResponseDTO>> getAllOffers() {
        List<OfferResponseDTO> offers = offerService.getAllOffers();
        return ResponseEntity.ok(offers);
    }

    // GET /offers/{id} → Récupérer une offre par id
    @GetMapping("/{id}")
    public ResponseEntity<OfferResponseDTO> getOfferById(@PathVariable Long id) {
        OfferResponseDTO offer = offerService.getOfferById(id);
        return ResponseEntity.ok(offer);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OfferResponseDTO> updateOffer(
            @PathVariable Long id,
            @RequestPart("data") @Valid OfferUpdateDTO updateDTO,
            @RequestPart(value = "imageUrl", required = false) MultipartFile image) {

        return ResponseEntity.ok(offerService.updateOffer(id, updateDTO, image));
    }

    // DELETE /offers/{id} → Supprimer une offre
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOffer(@PathVariable Long id) {
        offerService.deleteOffer(id);
        return ResponseEntity.noContent().build();
    }
}
