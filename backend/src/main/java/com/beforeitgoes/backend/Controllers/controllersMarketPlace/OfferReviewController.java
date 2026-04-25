package com.beforeitgoes.backend.Controllers.controllersMarketPlace;

import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferReviewService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferReviewRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferReviewResponseDTO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
public class OfferReviewController {

    private final OfferReviewService reviewService;

    @PostMapping
    public ResponseEntity<OfferReviewResponseDTO> createReview(
            @Valid @RequestBody OfferReviewRequestDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewService.createReview(dto, userDetails.getUsername()));
    }

    @GetMapping("/offer/{offerId}")
    public ResponseEntity<Page<OfferReviewResponseDTO>> getByOffer(
            @PathVariable Long offerId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(
                reviewService.getReviewsByOffer(offerId,
                        PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @GetMapping("/reservation/{reservationId}")
    public ResponseEntity<OfferReviewResponseDTO> getByReservation(
            @PathVariable Long reservationId) {
        return ResponseEntity.ok(reviewService.getReviewByReservation(reservationId));
    }

    @GetMapping("/reservation/{reservationId}/exists")
    public ResponseEntity<Map<String, Boolean>> hasReviewed(
            @PathVariable Long reservationId) {
        return ResponseEntity.ok(Map.of("reviewed", reviewService.hasReviewed(reservationId)));
    }
}
