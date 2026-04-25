package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferReviewRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReservationRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferReviewService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferReviewRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferReviewResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class OfferReviewServiceImpl implements OfferReviewService {

    private final OfferReviewRepository reviewRepository;
    private final ReservationRepository  reservationRepository;
    private final UserRepository         userRepository;

    @Override
    public OfferReviewResponseDTO createReview(OfferReviewRequestDTO dto, String clientEmail) {
        User client = userRepository.findByEmailIgnoreCase(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + clientEmail));

        if (client.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException("Only CLIENT users can submit a review.");

        Reservation reservation = reservationRepository.findById(dto.getReservationId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found: " + dto.getReservationId()));

        if (!reservation.getUser().getId().equals(client.getId()))
            throw new UnauthorizedRoleException("You can only review your own reservations.");

        if (reservation.getStatus() != ReservationStatus.COLLECTED)
            throw new IllegalStateException(
                    "You can only review a COLLECTED reservation. Current: " + reservation.getStatus());

        if (reviewRepository.existsByReservationId(dto.getReservationId()))
            throw new IllegalStateException(
                    "You have already reviewed reservation #" + dto.getReservationId());

        OfferReview review = OfferReview.builder()
                .offer(reservation.getOffer())
                .reservation(reservation)
                .client(client)
                .rating(dto.getRating())
                .comment(dto.getComment())
                .build();

        OfferReview saved = reviewRepository.save(review);
        log.info("Review #{} created: offer {} | client {} | rating {}",
                saved.getId(), reservation.getOffer().getId(), clientEmail, dto.getRating());

        return buildResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<OfferReviewResponseDTO> getReviewsByOffer(Long offerId, Pageable pageable) {
        return reviewRepository.findByOfferId(offerId, pageable)
                .map(this::buildResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public OfferReviewResponseDTO getReviewByReservation(Long reservationId) {
        OfferReview review = reviewRepository.findByReservationId(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No review for reservation: " + reservationId));
        return buildResponse(review);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasReviewed(Long reservationId) {
        return reviewRepository.existsByReservationId(reservationId);
    }

    private OfferReviewResponseDTO buildResponse(OfferReview r) {
        Long offerId = r.getOffer().getId();
        Double avg   = reviewRepository.findAverageRatingByOfferId(offerId);
        Long count   = reviewRepository.countByOfferId(offerId);

        return OfferReviewResponseDTO.builder()
                .id(r.getId())
                .offerId(offerId)
                .offerTitle(r.getOffer().getTitle())
                .reservationId(r.getReservation().getId())
                .clientId(r.getClient().getId())
                .clientName(r.getClient().getFullName())
                .rating(r.getRating())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .offerAverageRating(avg != null ? Math.round(avg * 10.0) / 10.0 : null)
                .offerReviewCount(count)
                .build();
    }
}
