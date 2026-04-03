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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class OfferService {

    private final OfferRepository     offerRepository;
    private final UserRepository      userRepository;
    private final CloudinaryService   cloudinaryService;
    private final OfferItemRepository offerItemRepository;
    private final RestTemplate        restTemplate;

    @Value("${ai.validation.url:http://localhost:8000/validate-image}")
    private String aiValidationUrl;

    // ✅ AJOUT — ResNet50 classifier URL
    @Value("${ai.classifier.url:http://localhost:8001/classify}")
    private String aiClassifierUrl;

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

        // ✅ AJOUT Step 1 — ResNet50 : image food ou non ?
        if (!isImageFood(image)) {
            throw new IllegalArgumentException(
                    "The uploaded image is not food-related. " +
                            "Please upload a relevant food image."
            );
        }

        // ✅ Step 2 — CLIP : vérifier que l'image correspond à la description
        String description = dto.getTitle() + " " + dto.getDescription();
        boolean isImageValid = validateImageWithAI(image, description);
        if (!isImageValid) {
            throw new IllegalArgumentException(
                    "The uploaded image does not match the offer description. " +
                            "Please upload a relevant food image."
            );
        }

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
    // ✅ AJOUT — ResNet50 : Classification food/non-food
    // ──────────────────────────────────────────────

    private boolean isImageFood(MultipartFile image) {
        try {
            byte[] compressed = compressImage(image);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            headers.set("ngrok-skip-browser-warning", "true");

            ByteArrayResource res = new ByteArrayResource(compressed) {
                @Override
                public String getFilename() { return "offer.jpg"; }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("image", res);

            HttpEntity<MultiValueMap<String, Object>> request = new HttpEntity<>(body, headers);

            RestTemplate rt = new RestTemplate();
            rt.setRequestFactory(new SimpleClientHttpRequestFactory() {{
                setConnectTimeout(15000);
                setReadTimeout(15000);
            }});

            ResponseEntity<Map> response = rt.postForEntity(
                    aiClassifierUrl, request, Map.class
            );

            if (response.getStatusCode() == HttpStatus.OK
                    && response.getBody() != null) {
                Boolean isFood = (Boolean) response.getBody().get("is_food");
                Double  conf   = ((Number) response.getBody()
                        .get("confidence")).doubleValue();
                log.info("🧠 ResNet50: is_food={}, confidence={}", isFood, conf);
                return Boolean.TRUE.equals(isFood);
            }

            log.warn("⚠️ ResNet50 returned unexpected response → blocking.");
            return false;

        } catch (Exception e) {
            log.warn("⚠️ ResNet50 classifier failed: {}", e.getMessage());
            return false;
        }
    }

    // ──────────────────────────────────────────────
    // ✅ VALIDATION IMAGE IA (CLIP)
    // ──────────────────────────────────────────────

    private boolean validateImageWithAI(MultipartFile image, String description) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            headers.set("ngrok-skip-browser-warning", "true");

            // ✅ Compresser l'image avant d'envoyer
            byte[] compressedBytes = compressImage(image);

            ByteArrayResource imageResource = new ByteArrayResource(compressedBytes) {
                @Override
                public String getFilename() { return "offer.jpg"; }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("image",       imageResource);
            body.add("description", description);

            HttpEntity<MultiValueMap<String, Object>> request = new HttpEntity<>(body, headers);

            RestTemplate restTemplateWithTimeout = new RestTemplate();
            restTemplateWithTimeout.setRequestFactory(
                    new SimpleClientHttpRequestFactory() {{
                        setConnectTimeout(20000);
                        setReadTimeout(20000);
                    }}
            );

            ResponseEntity<Map> response = restTemplateWithTimeout.postForEntity(
                    aiValidationUrl, request, Map.class
            );

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> result  = response.getBody();
                Boolean             isValid = (Boolean) result.get("is_valid");
                Double              score   = ((Number) result.get("similarity_score")).doubleValue();
                log.info("🤖 AI validation: score={}, valid={}", score, isValid);
                return Boolean.TRUE.equals(isValid);
            }

            log.warn("⚠️ AI validation returned unexpected response → blocking.");
            return false;

        } catch (Exception e) {
            log.warn("⚠️ AI validation failed: {}", e.getMessage());
            return false;
        }
    }

    // ✅ Compresser l'image en JPEG 224x224 max 100KB
    private byte[] compressImage(MultipartFile image) throws Exception {
        BufferedImage original = ImageIO.read(image.getInputStream());

        // Redimensionner à 224x224
        java.awt.image.BufferedImage resized = new java.awt.image.BufferedImage(224, 224,
                java.awt.image.BufferedImage.TYPE_INT_RGB);
        resized.getGraphics().drawImage(
                original.getScaledInstance(224, 224, java.awt.Image.SCALE_SMOOTH),
                0, 0, null
        );

        // Convertir en JPEG compressé
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(resized, "jpg", baos);

        log.info("🖼️ Image compressed: {} bytes → {} bytes",
                image.getSize(), baos.size());

        return baos.toByteArray();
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

        // ✅ Validation IA si nouvelle image uploadée
        if (image != null && !image.isEmpty()) {

            // ✅ AJOUT Step 1 — ResNet50
            if (!isImageFood(image)) {
                throw new IllegalArgumentException(
                        "The uploaded image is not food-related. " +
                                "Please upload a relevant food image."
                );
            }

            // ✅ Step 2 — CLIP
            String description = (dto.getTitle()       != null ? dto.getTitle()       : offer.getTitle()) + " "
                    + (dto.getDescription() != null ? dto.getDescription() : offer.getDescription());

            boolean isImageValid = validateImageWithAI(image, description);
            if (!isImageValid) {
                throw new IllegalArgumentException(
                        "The uploaded image does not match the offer description. " +
                                "Please upload a relevant food image."
                );
            }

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
    // HELPER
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