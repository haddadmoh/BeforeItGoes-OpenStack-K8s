package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferReviewRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferReviewResponseDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface OfferReviewService {
    OfferReviewResponseDTO createReview(OfferReviewRequestDTO dto, String clientEmail);
    Page<OfferReviewResponseDTO> getReviewsByOffer(Long offerId, Pageable pageable);
    OfferReviewResponseDTO getReviewByReservation(Long reservationId);
    boolean hasReviewed(Long reservationId);
}
