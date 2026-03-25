package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferItemRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class OfferService {

    private final OfferRepository   offerRepository;
    private final UserRepository    userRepository;
    private final CloudinaryService cloudinaryService;
    private final OfferItemRepository offerItemRepository;

    // ──────────────────────────────────────────────
    // CREATE
    // ──────────────────────────────────────────────

    public OfferResponseDTO createOffer(String vendorEmail, OfferRequestDTO dto, MultipartFile image) {

        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can create an offer. " +
                            "User " + vendorEmail + " has role: " + vendor.getRole());

        // ✅ Image obligatoire
        if (image == null || image.isEmpty())
            throw new IllegalArgumentException("Offer image is required.");

        if (dto.getPickupStartTime() != null &&
                dto.getPickupStartTime().isBefore(LocalDateTime.now()))
            throw new IllegalArgumentException("Pickup start time cannot be in the past.");

        if (dto.getPickupStartTime() != null && dto.getPickupEndTime() != null &&
                !dto.getPickupEndTime().isAfter(dto.getPickupStartTime()))
            throw new IllegalArgumentException("Pickup end time must be after pickup start time.");

        Offer offer = mapToEntity(dto);
        offer.setVendor(vendor);
        offer.setStatus(OfferStatus.ACTIVE);

        // ✅ Upload image — toujours présente ici
        offer.setImageUrl(cloudinaryService.uploadImage(image));

        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // READ ALL — paginé + search + filter (CLIENT)
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferPageResponseDTO getAllOffers(String search, OfferStatus status,
                                             int page, int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Offer> offerPage;

        boolean hasSearch = search != null && !search.isBlank();
        boolean hasStatus = status != null;

        if (hasSearch && hasStatus) {
            offerPage = offerRepository.findByTitleContainingIgnoreCaseAndStatus(
                    search.trim(), status, pageable);
        } else if (hasSearch) {
            offerPage = offerRepository.findByTitleContainingIgnoreCase(
                    search.trim(), pageable);
        } else if (hasStatus) {
            offerPage = offerRepository.findByStatus(status, pageable);
        } else {
            offerPage = offerRepository.findAll(pageable);
        }

        return buildPageResponse(offerPage);
    }

    // ──────────────────────────────────────────────
    // READ MY OFFERS — paginé + search + filter (VENDOR)
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferPageResponseDTO getMyOffers(String vendorEmail, String search,
                                            OfferStatus status, int page, int size) {

        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can access their offers.");

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Offer> offerPage;

        boolean hasSearch = search != null && !search.isBlank();
        boolean hasStatus = status != null;

        if (hasSearch && hasStatus) {
            offerPage = offerRepository.findByVendorIdAndTitleContainingIgnoreCaseAndStatus(
                    vendor.getId(), search.trim(), status, pageable);
        } else if (hasSearch) {
            offerPage = offerRepository.findByVendorIdAndTitleContainingIgnoreCase(
                    vendor.getId(), search.trim(), pageable);
        } else if (hasStatus) {
            offerPage = offerRepository.findByVendorIdAndStatus(
                    vendor.getId(), status, pageable);
        } else {
            offerPage = offerRepository.findByVendorId(vendor.getId(), pageable);
        }

        return buildPageResponse(offerPage);
    }

    // ──────────────────────────────────────────────
    // READ BY ID
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferResponseDTO getOfferById(Long id) {
        return mapToResponseDTO(offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id)));
    }

    // ──────────────────────────────────────────────
    // UPDATE
    // ──────────────────────────────────────────────

    public OfferResponseDTO updateOffer(Long id, String vendorEmail,
                                        OfferUpdateDTO dto, MultipartFile image) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can update an offer.");

        if (!offer.getVendor().getId().equals(vendor.getId()))
            throw new UnauthorizedRoleException(
                    "You are not allowed to update this offer. It belongs to another vendor.");

        LocalDateTime newStart = dto.getPickupStartTime() != null
                ? dto.getPickupStartTime() : offer.getPickupStartTime();
        LocalDateTime newEnd   = dto.getPickupEndTime()   != null
                ? dto.getPickupEndTime()   : offer.getPickupEndTime();

        boolean datesChanged = dto.getPickupStartTime() != null || dto.getPickupEndTime() != null;

        if (datesChanged) {
            if (newStart != null && newStart.isBefore(LocalDateTime.now()))
                throw new IllegalArgumentException("Pickup start time cannot be in the past.");
            if (newStart != null && newEnd != null && !newEnd.isAfter(newStart))
                throw new IllegalArgumentException("Pickup end time must be after pickup start time.");
        }

        if (dto.getTitle() != null)           offer.setTitle(dto.getTitle());
        if (dto.getDescription() != null)     offer.setDescription(dto.getDescription());
        if (dto.getOriginalPrice() != null)   offer.setOriginalPrice(dto.getOriginalPrice());
        if (dto.getDiscountedPrice() != null) offer.setDiscountedPrice(dto.getDiscountedPrice());
        if (dto.getCategory() != null)        offer.setCategory(dto.getCategory());
        if (dto.getPickupStartTime() != null) offer.setPickupStartTime(dto.getPickupStartTime());
        if (dto.getPickupEndTime() != null)   offer.setPickupEndTime(dto.getPickupEndTime());

        // ✅ Quantité : SOLD_OUT / ACTIVE
        if (dto.getQuantityAvailable() != null) {
            offer.setQuantityAvailable(dto.getQuantityAvailable());
            if (dto.getQuantityAvailable() > 0 && offer.getStatus() == OfferStatus.SOLD_OUT) {
                offer.setStatus(OfferStatus.ACTIVE);
                log.info("Offer {} SOLD_OUT → ACTIVE (qty updated)", offer.getId());
            }
            if (dto.getQuantityAvailable() == 0 && offer.getStatus() == OfferStatus.ACTIVE) {
                offer.setStatus(OfferStatus.SOLD_OUT);
                log.info("Offer {} ACTIVE → SOLD_OUT (qty = 0)", offer.getId());
            }
        }

        // ✅ Dates valides : EXPIRED → ACTIVE ou SOLD_OUT
        if (datesChanged && offer.getStatus() == OfferStatus.EXPIRED) {
            boolean startValid = newStart != null && newStart.isAfter(LocalDateTime.now());
            boolean endValid   = newEnd   != null && newEnd.isAfter(LocalDateTime.now());
            if (startValid && endValid) {
                int currentQty = dto.getQuantityAvailable() != null
                        ? dto.getQuantityAvailable() : offer.getQuantityAvailable();
                if (currentQty > 0) {
                    offer.setStatus(OfferStatus.ACTIVE);
                    log.info("Offer {} EXPIRED → ACTIVE (dates updated)", offer.getId());
                } else {
                    offer.setStatus(OfferStatus.SOLD_OUT);
                    log.info("Offer {} EXPIRED → SOLD_OUT (dates updated, stock = 0)", offer.getId());
                }
            }
        }

        if (image != null && !image.isEmpty()) {
            if (offer.getImageUrl() != null)
                cloudinaryService.deleteImage(offer.getImageUrl());
            offer.setImageUrl(cloudinaryService.uploadImage(image));
        }

        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // DELETE
    // ──────────────────────────────────────────────

    public void deleteOffer(Long id, String vendorEmail) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can delete an offer.");

        if (!offer.getVendor().getId().equals(vendor.getId()))
            throw new UnauthorizedRoleException(
                    "You are not allowed to delete this offer. It belongs to another vendor.");

        if (offer.getImageUrl() != null)
            cloudinaryService.deleteImage(offer.getImageUrl());

        offerRepository.delete(offer);
    }

    // ──────────────────────────────────────────────
    // ✅ EXPIRE OVERDUE OFFERS — appelé par OfferScheduler
    // ──────────────────────────────────────────────

    @Transactional
    public void expireOverdueOffers() {
        LocalDateTime now = LocalDateTime.now();

        // Récupérer toutes les offres ACTIVE dont pickupEndTime est dépassé
        List<Offer> toExpire = offerRepository.findExpiredOffers(OfferStatus.ACTIVE, now);

        if (toExpire.isEmpty()) {
            log.debug("⏰ No overdue offers to expire.");
            return;
        }

        log.info("⏰ Expiring {} overdue offer(s)…", toExpire.size());

        toExpire.forEach(offer -> {
            offer.setStatus(OfferStatus.EXPIRED);
            log.info("✅ Offer #{} '{}' → EXPIRED (pickupEndTime: {})",
                    offer.getId(), offer.getTitle(), offer.getPickupEndTime());
        });

        offerRepository.saveAll(toExpire);

        log.info("✅ {} offer(s) successfully marked as EXPIRED.", toExpire.size());
    }

    // ──────────────────────────────────────────────
    // HELPER — Build paginated response
    // ──────────────────────────────────────────────

    private OfferPageResponseDTO buildPageResponse(Page<Offer> page) {
        return OfferPageResponseDTO.builder()
                .content(page.getContent().stream()
                        .map(this::mapToResponseDTO)
                        .collect(Collectors.toList()))
                .currentPage(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .isFirst(page.isFirst())
                .isLast(page.isLast())
                .build();
    }

    // ──────────────────────────────────────────────
    // MAPPERS
    // ──────────────────────────────────────────────

    private Offer mapToEntity(OfferRequestDTO dto) {
        return Offer.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .originalPrice(dto.getOriginalPrice())
                .discountedPrice(dto.getDiscountedPrice())
                .quantityAvailable(dto.getQuantityAvailable())
                .imageUrl(dto.getImageUrl())
                .pickupStartTime(dto.getPickupStartTime())
                .pickupEndTime(dto.getPickupEndTime())
                .category(dto.getCategory())
                .build();
    }

    private OfferResponseDTO mapToResponseDTO(Offer offer) {
        // ✅ Récupérer les items liés à cette offre
        List<OfferItemResponseDTO> items = offerItemRepository.findByOfferId(offer.getId())
                .stream()
                .map(item -> OfferItemResponseDTO.builder()
                        .id(item.getId())
                        .name(item.getName())
                        .quantity(item.getQuantity())
                        .offerId(offer.getId())
                        .build())
                .collect(Collectors.toList());
        return OfferResponseDTO.builder()
                .id(offer.getId())
                .title(offer.getTitle())
                .description(offer.getDescription())
                .originalPrice(offer.getOriginalPrice())
                .discountedPrice(offer.getDiscountedPrice())
                .quantityAvailable(offer.getQuantityAvailable())
                .imageUrl(offer.getImageUrl())
                .pickupStartTime(offer.getPickupStartTime())
                .pickupEndTime(offer.getPickupEndTime())
                .category(offer.getCategory())
                .status(offer.getStatus())
                .items(items)
                .vendorId(offer.getVendor().getId())
                .createdAt(offer.getCreatedAt())
                .build();
    }
}