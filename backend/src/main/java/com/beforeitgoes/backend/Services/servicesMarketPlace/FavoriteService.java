package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Favorite;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.FavoriteRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.FavoriteResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final UserRepository     userRepository;
    private final OfferRepository    offerRepository;

    // ──────────────────────────────────────────────
    // ADD TO FAVORITES
    // ──────────────────────────────────────────────

    public FavoriteResponseDTO addToFavorites(Long offerId, String clientEmail) {

        User client = getClientOrThrow(clientEmail);
        Offer offer = getOfferOrThrow(offerId);

        // ✅ Vérifier que l'offre est ACTIVE
        if (offer.getStatus() != OfferStatus.ACTIVE) {
            throw new IllegalArgumentException(
                    "You can only add active offers to favorites. " +
                            "This offer is currently " + offer.getStatus() + "."
            );
        }

        // ✅ Vérifier doublon
        if (favoriteRepository.existsByUserIdAndOfferId(client.getId(), offerId)) {
            throw new IllegalStateException(
                    "Offer #" + offerId + " is already in your favorites."
            );
        }

        Favorite favorite = Favorite.builder()
                .user(client)
                .offer(offer)
                .build();

        Favorite saved = favoriteRepository.save(favorite);
        log.info("✅ Offer #{} added to favorites by {}", offerId, clientEmail);

        return mapToDTO(saved);
    }

    // ──────────────────────────────────────────────
    // REMOVE FROM FAVORITES
    // ──────────────────────────────────────────────

    public void removeFromFavorites(Long offerId, String clientEmail) {

        User client = getClientOrThrow(clientEmail);

        // ✅ Vérifier que le favori existe
        if (!favoriteRepository.existsByUserIdAndOfferId(client.getId(), offerId)) {
            throw new ResourceNotFoundException(
                    "Offer #" + offerId + " is not in your favorites."
            );
        }

        favoriteRepository.deleteByUserIdAndOfferId(client.getId(), offerId);
        log.info("🗑️ Offer #{} removed from favorites by {}", offerId, clientEmail);
    }

    // ──────────────────────────────────────────────
    // GET MY FAVORITES
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<FavoriteResponseDTO> getMyFavorites(String clientEmail) {

        User client = getClientOrThrow(clientEmail);

        return favoriteRepository.findByUserId(client.getId())
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // IS FAVORITE — pour enrichir les listes d'offres
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public boolean isFavorite(Long offerId, String clientEmail) {
        try {
            User client = getClientOrThrow(clientEmail);
            return favoriteRepository.existsByUserIdAndOfferId(client.getId(), offerId);
        } catch (Exception e) {
            return false;
        }
    }

    // ──────────────────────────────────────────────
    // HELPERS
    // ──────────────────────────────────────────────

    private User getClientOrThrow(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found: " + email));

        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException(
                    "Only users with role CLIENT can manage favorites.");

        return user;
    }

    private Offer getOfferOrThrow(Long offerId) {
        return offerRepository.findById(offerId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offer not found with id: " + offerId));
    }

    private FavoriteResponseDTO mapToDTO(Favorite favorite) {
        Offer offer         = favorite.getOffer();
        long  favoriteCount = favoriteRepository.countByOfferId(offer.getId());

        return FavoriteResponseDTO.builder()
                .id(favorite.getId())
                .createdAt(favorite.getCreatedAt())
                .offerId(offer.getId())
                .offerTitle(offer.getTitle())
                .offerDescription(offer.getDescription())
                .originalPrice(offer.getOriginalPrice())
                .discountedPrice(offer.getDiscountedPrice())
                .imageUrl(offer.getImageUrl())
                .status(offer.getStatus())
                .category(offer.getCategory())
                .pickupStartTime(offer.getPickupStartTime())
                .pickupEndTime(offer.getPickupEndTime())
                .vendorId(offer.getVendor().getId())
                .favoriteCount(favoriteCount)
                .build();
    }
}