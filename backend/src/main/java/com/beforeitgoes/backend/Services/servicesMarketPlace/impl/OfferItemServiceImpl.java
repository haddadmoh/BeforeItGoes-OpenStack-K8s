package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferItem;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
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
    private final UserRepository      userRepository;   // ✅ nécessaire pour résoudre l'user et son rôle

    // ──────────────────────────────────────────────
    // ADD ITEM — VENDOR propriétaire ou ✅ ADMIN
    // ──────────────────────────────────────────────

    @Override
    public OfferItemResponseDTO addItem(Long offerId, OfferItemRequestDTO dto, String userEmail) {

        Offer offer = findOfferOrThrow(offerId);
        User  user  = findUserOrThrow(userEmail);

        // ✅ Option A : VENDOR propriétaire OU ADMIN
        checkAccessOrThrow(offer, user, "add items to");

        // ✅ ADMIN peut modifier même une offre EXPIRED/SOLD_OUT
        if (user.getRole() != Role.ADMIN)
            checkOfferModifiable(offer);

        if (dto.getQuantity() <= 0)
            throw new IllegalArgumentException("Quantity must be greater than 0.");

        OfferItem item = OfferItem.builder()
                .name(dto.getName())
                .quantity(dto.getQuantity())
                .offer(offer)
                .build();

        OfferItem saved = offerItemRepository.save(item);
        log.info("✅ Item '{}' added to offer #{} by {} ({})",
                saved.getName(), offerId, userEmail, user.getRole());

        return mapToDTO(saved);
    }

    // ──────────────────────────────────────────────
    // GET ITEMS BY OFFER — lecture publique
    // ──────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<OfferItemResponseDTO> getItemsByOffer(Long offerId) {

        if (!offerRepository.existsById(offerId))
            throw new ResourceNotFoundException("Offer not found with id: " + offerId);

        return offerItemRepository.findByOfferId(offerId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // UPDATE ITEM — VENDOR propriétaire ou ✅ ADMIN
    // ──────────────────────────────────────────────

    @Override
    public OfferItemResponseDTO updateItem(Long itemId, OfferItemRequestDTO dto, String userEmail) {

        OfferItem item  = findItemOrThrow(itemId);
        Offer     offer = item.getOffer();
        User      user  = findUserOrThrow(userEmail);

        // ✅ Option A : VENDOR propriétaire OU ADMIN
        checkAccessOrThrow(offer, user, "update items of");

        // ✅ ADMIN peut modifier même une offre EXPIRED/SOLD_OUT
        if (user.getRole() != Role.ADMIN)
            checkOfferModifiable(offer);

        if (dto.getQuantity() <= 0)
            throw new IllegalArgumentException("Quantity must be greater than 0.");

        if (dto.getName() != null && !dto.getName().isBlank())
            item.setName(dto.getName());

        item.setQuantity(dto.getQuantity());

        OfferItem saved = offerItemRepository.save(item);
        log.info("✅ Item #{} updated in offer #{} by {} ({})",
                itemId, offer.getId(), userEmail, user.getRole());

        return mapToDTO(saved);
    }

    // ──────────────────────────────────────────────
    // DELETE ITEM — VENDOR propriétaire ou ✅ ADMIN
    // ──────────────────────────────────────────────

    @Override
    public void deleteItem(Long itemId, String userEmail) {

        OfferItem item  = findItemOrThrow(itemId);
        Offer     offer = item.getOffer();
        User      user  = findUserOrThrow(userEmail);

        // ✅ Option A : VENDOR propriétaire OU ADMIN
        checkAccessOrThrow(offer, user, "delete items from");

        // ✅ ADMIN peut supprimer même sur une offre EXPIRED/SOLD_OUT
        if (user.getRole() != Role.ADMIN)
            checkOfferModifiable(offer);

        offerItemRepository.delete(item);
        log.info("🗑️ Item #{} deleted from offer #{} by {} ({})",
                itemId, offer.getId(), userEmail, user.getRole());
    }

    // ──────────────────────────────────────────────
    // HELPERS PRIVÉS
    // ──────────────────────────────────────────────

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

    private User findUserOrThrow(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + email));
    }

    /**
     * ✅ Option A — Vérifie que l'user est soit :
     *   - le VENDOR propriétaire de l'offre
     *   - un ADMIN (accès total)
     */
    private void checkAccessOrThrow(Offer offer, User user, String action) {
        boolean isVendorOwner = user.getRole() == Role.VENDOR
                && offer.getVendor().getEmail().equals(user.getEmail());
        boolean isAdmin       = user.getRole() == Role.ADMIN;

        if (!isVendorOwner && !isAdmin)
            throw new UnauthorizedRoleException(
                    "You are not allowed to " + action + " this offer. " +
                            "Only the owner vendor or an admin can perform this action.");
    }

    /**
     * Bloque la modification si l'offre est EXPIRED ou SOLD_OUT.
     * Non appliqué aux admins (ils peuvent tout faire).
     */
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