package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferItem;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferItemRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.OfferItemService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferItemRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferItemResponseDTO;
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
public class OfferItemServiceImpl implements OfferItemService {

    private final OfferItemRepository offerItemRepository;
    private final OfferRepository     offerRepository;

    // ── ✅ Ajouter un item ────────────────────────────────

    @Override
    public OfferItemResponseDTO addItem(Long offerId, OfferItemRequestDTO dto, String vendorEmail) {

        Offer offer = findOfferOrThrow(offerId);

        // Vérifier que c'est le bon vendor
        checkVendorOwnership(offer, vendorEmail);

        // Vérifier que l'offre est modifiable
        checkOfferModifiable(offer);

        // Vérifier quantité > 0
        if (dto.getQuantity() <= 0)
            throw new IllegalArgumentException("Quantity must be greater than 0.");

        OfferItem item = OfferItem.builder()
                .name(dto.getName())
                .quantity(dto.getQuantity())
                .offer(offer)
                .build();

        OfferItem saved = offerItemRepository.save(item);
        log.info("✅ Item '{}' added to offer #{}", saved.getName(), offerId);

        return mapToDTO(saved);
    }

    // ── ✅ Récupérer tous les items d'une offre ───────────

    @Override
    @Transactional(readOnly = true)
    public List<OfferItemResponseDTO> getItemsByOffer(Long offerId) {

        // Vérifier que l'offre existe
        if (!offerRepository.existsById(offerId))
            throw new ResourceNotFoundException("Offer not found with id: " + offerId);

        return offerItemRepository.findByOfferId(offerId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    // ── ✅ Modifier un item ───────────────────────────────

    @Override
    public OfferItemResponseDTO updateItem(Long itemId, OfferItemRequestDTO dto, String vendorEmail) {

        OfferItem item = findItemOrThrow(itemId);
        Offer offer    = item.getOffer();

        // Vérifier que c'est le bon vendor
        checkVendorOwnership(offer, vendorEmail);

        // Vérifier que l'offre est modifiable
        checkOfferModifiable(offer);

        // Vérifier quantité > 0
        if (dto.getQuantity() <= 0)
            throw new IllegalArgumentException("Quantity must be greater than 0.");

        if (dto.getName() != null && !dto.getName().isBlank())
            item.setName(dto.getName());

        item.setQuantity(dto.getQuantity());

        OfferItem saved = offerItemRepository.save(item);
        log.info("✅ Item #{} updated in offer #{}", itemId, offer.getId());

        return mapToDTO(saved);
    }

    // ── ✅ Supprimer un item ──────────────────────────────

    @Override
    public void deleteItem(Long itemId, String vendorEmail) {

        OfferItem item = findItemOrThrow(itemId);
        Offer offer    = item.getOffer();

        // Vérifier que c'est le bon vendor
        checkVendorOwnership(offer, vendorEmail);

        // Vérifier que l'offre est modifiable
        checkOfferModifiable(offer);

        offerItemRepository.delete(item);
        log.info("🗑️ Item #{} deleted from offer #{}", itemId, offer.getId());
    }

    // ── Helpers ───────────────────────────────────────────

    private Offer findOfferOrThrow(Long offerId) {
        return offerRepository.findById(offerId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offer not found with id: " + offerId));
    }

    private OfferItem findItemOrThrow(Long itemId) {
        return offerItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "OfferItem not found with id: " + itemId));
    }

    private void checkVendorOwnership(Offer offer, String vendorEmail) {
        if (!offer.getVendor().getEmail().equals(vendorEmail))
            throw new UnauthorizedRoleException(
                    "You are not allowed to manage items of this offer.");
    }

    private void checkOfferModifiable(Offer offer) {
        if (offer.getStatus() == OfferStatus.EXPIRED ||
                offer.getStatus() == OfferStatus.SOLD_OUT)
            throw new IllegalStateException(
                    "Cannot modify items of an offer with status: " + offer.getStatus());
    }

    private OfferItemResponseDTO mapToDTO(OfferItem item) {
        return OfferItemResponseDTO.builder()
                .id(item.getId())
                .name(item.getName())
                .quantity(item.getQuantity())
                .offerId(item.getOffer().getId())
                .build();
    }
}