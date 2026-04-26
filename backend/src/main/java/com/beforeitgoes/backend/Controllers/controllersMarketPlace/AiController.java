package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.AiService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * AI-powered endpoints for pricing, recommendations, dispatch, and ETA.
 */
@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    /**
     * GET /ai/pricing/{offerId}
     * Returns the current price, AI-suggested price, and the reason for the change.
     */
    @GetMapping("/pricing/{offerId}")
    public ResponseEntity<AiPricingResponseDTO> getPricing(@PathVariable Long offerId) {
        return ResponseEntity.ok(aiService.suggestPrice(offerId));
    }

    /**
     * GET /ai/recommend/{userId}
     * Returns the top 5 AI-recommended offers for a given user, scored by preference.
     */
    @GetMapping("/recommend/{userId}")
    public ResponseEntity<List<AiRecommendedOfferDTO>> recommend(@PathVariable Long userId) {
        return ResponseEntity.ok(aiService.recommend(userId));
    }

    /**
     * POST /ai/dispatch/{reservationId}
     * Returns the best-matched driver for a reservation with route explanation.
     * If a delivery already exists it returns existing driver info.
     */
    @PostMapping("/dispatch/{reservationId}")
    public ResponseEntity<AiDispatchResponseDTO> dispatch(@PathVariable Long reservationId) {
        return ResponseEntity.ok(aiService.dispatchDriver(reservationId));
    }

    /**
     * POST /ai/eta
     * Computes ETA between two coordinates using OSRM routing.
     * Body: { originLat, originLng, destinationLat, destinationLng, preparationMinutes }
     */
    @PostMapping("/eta")
    public ResponseEntity<AiEtaResponseDTO> computeEta(@RequestBody AiEtaRequestDTO request) {
        return ResponseEntity.ok(aiService.computeEta(request));
    }
}
