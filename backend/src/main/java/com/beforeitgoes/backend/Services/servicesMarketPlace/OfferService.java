package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.OfferStatus;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.OfferUpdateDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class OfferService {

    private final OfferRepository offerRepository;
    private final UserRepository userRepository;
    private final CloudinaryService cloudinaryService;

    // ──────────────────────────────────────────────
    // CREATE
    // ──────────────────────────────────────────────

    public OfferResponseDTO createOffer(Long vendorId, OfferRequestDTO dto, MultipartFile image) {
        User vendor = userRepository.findById(vendorId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Utilisateur introuvable avec l'id : " + vendorId));

        if (vendor.getRole() != Role.VENDOR) {
            throw new UnauthorizedRoleException(
                    "L'utilisateur avec l'id " + vendorId + " n'a pas le rôle VENDOR.");
        }

        Offer offer = mapToEntity(dto);
        offer.setVendor(vendor);
        offer.setStatus(OfferStatus.ACTIVE);

        // Upload image si fournie
        if (image != null && !image.isEmpty()) {
            String imageUrl = cloudinaryService.uploadImage(image);
            offer.setImageUrl(imageUrl);
        }

        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // READ ALL
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<OfferResponseDTO> getAllOffers() {
        return offerRepository.findAll()
                .stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // READ BY ID
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferResponseDTO getOfferById(Long id) {
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));
        return mapToResponseDTO(offer);
    }

    // ──────────────────────────────────────────────
    // UPDATE
    // ──────────────────────────────────────────────

    public OfferResponseDTO updateOffer(Long id, OfferUpdateDTO dto, MultipartFile image) {
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        if (dto.getTitle() != null)             offer.setTitle(dto.getTitle());
        if (dto.getDescription() != null)       offer.setDescription(dto.getDescription());
        if (dto.getOriginalPrice() != null)     offer.setOriginalPrice(dto.getOriginalPrice());
        if (dto.getDiscountedPrice() != null)   offer.setDiscountedPrice(dto.getDiscountedPrice());
        if (dto.getQuantityAvailable() != null) offer.setQuantityAvailable(dto.getQuantityAvailable());
        if (dto.getPickupStartTime() != null)   offer.setPickupStartTime(dto.getPickupStartTime());
        if (dto.getPickupEndTime() != null)     offer.setPickupEndTime(dto.getPickupEndTime());
        if (dto.getCategory() != null)          offer.setCategory(dto.getCategory());

        // Nouvelle image → supprimer l'ancienne et uploader la nouvelle
        if (image != null && !image.isEmpty()) {
            if (offer.getImageUrl() != null) {
                cloudinaryService.deleteImage(offer.getImageUrl());
            }
            offer.setImageUrl(cloudinaryService.uploadImage(image));
        }

        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // DELETE
    // ──────────────────────────────────────────────

    public void deleteOffer(Long id) {
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        // Supprimer l'image Cloudinary si elle existe
        if (offer.getImageUrl() != null) {
            cloudinaryService.deleteImage(offer.getImageUrl());
        }

        offerRepository.delete(offer);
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
                .vendorId(offer.getVendor().getId())
                .createdAt(offer.getCreatedAt())
                .build();
    }
}
