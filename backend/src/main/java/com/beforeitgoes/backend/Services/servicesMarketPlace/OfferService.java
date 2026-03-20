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

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class OfferService {

    private final OfferRepository    offerRepository;
    private final UserRepository     userRepository;
    private final CloudinaryService  cloudinaryService;

    // ──────────────────────────────────────────────
    // CREATE — vendorEmail extrait du token JWT
    // ──────────────────────────────────────────────

    public OfferResponseDTO createOffer(String vendorEmail, OfferRequestDTO dto, MultipartFile image) {

        // ✅ Récupérer le vendor depuis son email (extrait du token)
        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        // ✅ Vérifier le rôle VENDOR
        if (vendor.getRole() != Role.VENDOR) {
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can create an offer. " +
                            "User " + vendorEmail + " has role: " + vendor.getRole());
        }

        // ✅ Validation 1 — pickupStartTime ne peut pas être dans le passé
        if (dto.getPickupStartTime() != null) {
            if (dto.getPickupStartTime().isBefore(LocalDateTime.now())) {
                throw new IllegalArgumentException(
                        "Pickup start time cannot be in the past. " +
                                "Minimum allowed: " + LocalDateTime.now());
            }
        }

// ✅ Validation 2 — pickupEndTime doit être après pickupStartTime
        if (dto.getPickupStartTime() != null && dto.getPickupEndTime() != null) {
            if (!dto.getPickupEndTime().isAfter(dto.getPickupStartTime())) {
                throw new IllegalArgumentException(
                        "Pickup end time must be after pickup start time.");
            }
        }

        Offer offer = mapToEntity(dto);
        offer.setVendor(vendor);
        offer.setStatus(OfferStatus.ACTIVE);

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
    // UPDATE — vérifie que le vendor connecté est bien le propriétaire
    // ──────────────────────────────────────────────

    public OfferResponseDTO updateOffer(Long id, String vendorEmail, OfferUpdateDTO dto, MultipartFile image) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        // ✅ Vérifier que l'offre appartient au vendor connecté
        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR) {
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can update an offer.");
        }

        if (!offer.getVendor().getId().equals(vendor.getId())) {
            throw new UnauthorizedRoleException(
                    "You are not allowed to update this offer. It belongs to another vendor.");
        }

        // ✅ Validation dates lors de la mise à jour
        LocalDateTime newStart = dto.getPickupStartTime() != null
                ? dto.getPickupStartTime() : offer.getPickupStartTime();
        LocalDateTime newEnd   = dto.getPickupEndTime()   != null
                ? dto.getPickupEndTime()   : offer.getPickupEndTime();

        if (newStart != null && newStart.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Pickup start time cannot be in the past.");
        }

        if (newStart != null && newEnd != null && !newEnd.isAfter(newStart)) {
            throw new IllegalArgumentException(
                    "Pickup end time must be after pickup start time.");
        }

        if (dto.getTitle() != null)             offer.setTitle(dto.getTitle());
        if (dto.getDescription() != null)       offer.setDescription(dto.getDescription());
        if (dto.getOriginalPrice() != null)     offer.setOriginalPrice(dto.getOriginalPrice());
        if (dto.getDiscountedPrice() != null)   offer.setDiscountedPrice(dto.getDiscountedPrice());
        if (dto.getQuantityAvailable() != null) offer.setQuantityAvailable(dto.getQuantityAvailable());
        if (dto.getPickupStartTime() != null)   offer.setPickupStartTime(dto.getPickupStartTime());
        if (dto.getPickupEndTime() != null)     offer.setPickupEndTime(dto.getPickupEndTime());
        if (dto.getCategory() != null)          offer.setCategory(dto.getCategory());

        if (image != null && !image.isEmpty()) {
            if (offer.getImageUrl() != null) {
                cloudinaryService.deleteImage(offer.getImageUrl());
            }
            offer.setImageUrl(cloudinaryService.uploadImage(image));
        }

        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // DELETE — vérifie que le vendor connecté est bien le propriétaire
    // ──────────────────────────────────────────────

    public void deleteOffer(Long id, String vendorEmail) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        // ✅ Vérifier que l'offre appartient au vendor connecté
        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR) {
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can delete an offer.");
        }

        if (!offer.getVendor().getId().equals(vendor.getId())) {
            throw new UnauthorizedRoleException(
                    "You are not allowed to delete this offer. It belongs to another vendor.");
        }

        if (offer.getImageUrl() != null) {
            cloudinaryService.deleteImage(offer.getImageUrl());
        }

        offerRepository.delete(offer);
    }


    // ──────────────────────────────────────────────
// READ BY VENDOR — offres du vendor connecté
// ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<OfferResponseDTO> getMyOffers(String vendorEmail) {

        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + vendorEmail));

        if (vendor.getRole() != Role.VENDOR) {
            throw new UnauthorizedRoleException(
                    "Only users with role VENDOR can access their offers.");
        }

        return offerRepository.findByVendorId(vendor.getId())
                .stream()
                .map(this::mapToResponseDTO)
                .collect(Collectors.toList());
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