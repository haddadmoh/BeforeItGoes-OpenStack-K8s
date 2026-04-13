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

import java.io.IOException;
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

    @Value("${ai.validation.url:http://localhost:8000/validate-food-advanced}")
    private String aiValidationUrl;

    @Value("${ai.classifier.url:http://localhost:8000/classify-detailed}")
    private String aiClassifierUrl;

    @Value("${ai.connection.timeout:20000}")
    private int connectionTimeout;

    @Value("${ai.read.timeout:20000}")
    private int readTimeout;

    // ──────────────────────────────────────────────
    // CREATE — VENDOR ou ADMIN
    // ──────────────────────────────────────────────

    public OfferResponseDTO createOffer(String userEmail, OfferRequestDTO dto, MultipartFile image) {

        User user = getUserOrThrow(userEmail);

        // ✅ Option A : VENDOR ou ADMIN peuvent créer une offre
        if (user.getRole() != Role.VENDOR && user.getRole() != Role.ADMIN)
            throw new UnauthorizedRoleException(
                    "Only VENDOR or ADMIN users can create an offer. " +
                            "User " + userEmail + " has role: " + user.getRole());

        if (image == null || image.isEmpty())
            throw new IllegalArgumentException("Offer image is required.");

        AIValidationResult validationResult = validateImageWithNewAI(image,
                dto.getTitle(), dto.getDescription());

        if (!validationResult.isValid())
            throw new IllegalArgumentException(validationResult.getMessage());

        if (dto.getPickupStartTime() != null &&
                dto.getPickupStartTime().isBefore(LocalDateTime.now()))
            throw new IllegalArgumentException("Pickup start time cannot be in the past.");

        if (dto.getPickupStartTime() != null && dto.getPickupEndTime() != null &&
                !dto.getPickupEndTime().isAfter(dto.getPickupStartTime()))
            throw new IllegalArgumentException("Pickup end time must be after pickup start time.");

        Offer offer = mapToEntity(dto);
        offer.setVendor(user);
        offer.setStatus(OfferStatus.ACTIVE);
        offer.setImageUrl(cloudinaryService.uploadImage(image));

        log.info("✅ Offer created by {} ({}) with AI validation: {}",
                userEmail, user.getRole(), validationResult);

        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // READ ALL
    // CLIENT → voit uniquement ACTIVE
    // VENDOR → voit tout (paginated)
    // ✅ ADMIN → voit tout (paginated)
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferPageResponseDTO getAllOffers(String search, OfferStatus status,
                                             int page, int size, String userEmail) {

        User user = getUserOrThrow(userEmail);

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Offer> offerPage;

        // ✅ CLIENT forcé sur ACTIVE — VENDOR et ADMIN voient tout
        boolean isClient = user.getRole() == Role.CLIENT;
        OfferStatus effectiveStatus = isClient ? OfferStatus.ACTIVE : status;

        boolean hasSearch = search != null && !search.isBlank();
        boolean hasStatus = effectiveStatus != null;

        if (hasSearch && hasStatus) {
            offerPage = offerRepository.findByTitleContainingIgnoreCaseAndStatus(
                    search.trim(), effectiveStatus, pageable);
        } else if (hasSearch) {
            offerPage = offerRepository.findByTitleContainingIgnoreCase(search.trim(), pageable);
        } else if (hasStatus) {
            offerPage = offerRepository.findByStatus(effectiveStatus, pageable);
        } else {
            offerPage = offerRepository.findAll(pageable);
        }

        return buildPageResponse(offerPage);
    }

    // ──────────────────────────────────────────────
    // READ MY OFFERS — VENDOR seulement
    // ✅ ADMIN utilise getAllOffers() pour voir tout
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferPageResponseDTO getMyOffers(String vendorEmail, String search,
                                            OfferStatus status, int page, int size) {

        User vendor = getUserOrThrow(vendorEmail);

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException("Only VENDOR users can access their own offers list.");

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
            offerPage = offerRepository.findByVendorIdAndStatus(vendor.getId(), status, pageable);
        } else {
            offerPage = offerRepository.findByVendorId(vendor.getId(), pageable);
        }

        return buildPageResponse(offerPage);
    }

    // ──────────────────────────────────────────────
    // READ BY ID — tout le monde
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferResponseDTO getOfferById(Long id) {
        return mapToResponseDTO(offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id)));
    }

    // ──────────────────────────────────────────────
    // UPDATE — VENDOR propriétaire ou ✅ ADMIN
    // ──────────────────────────────────────────────

    public OfferResponseDTO updateOffer(Long id, String userEmail,
                                        OfferUpdateDTO dto, MultipartFile image) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        User user = getUserOrThrow(userEmail);

        // ✅ Option A : VENDOR propriétaire OU ADMIN
        boolean isVendorOwner = user.getRole() == Role.VENDOR
                && offer.getVendor().getId().equals(user.getId());
        boolean isAdmin       = user.getRole() == Role.ADMIN;

        if (!isVendorOwner && !isAdmin)
            throw new UnauthorizedRoleException(
                    "You are not allowed to update this offer. " +
                            "Only the owner vendor or an admin can update it.");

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

        if (dto.getQuantityAvailable() != null) {
            offer.setQuantityAvailable(dto.getQuantityAvailable());
            if (dto.getQuantityAvailable() > 0 && offer.getStatus() == OfferStatus.SOLD_OUT) {
                offer.setStatus(OfferStatus.ACTIVE);
                log.info("Offer {} SOLD_OUT → ACTIVE (qty updated by {})", offer.getId(), userEmail);
            }
            if (dto.getQuantityAvailable() == 0 && offer.getStatus() == OfferStatus.ACTIVE) {
                offer.setStatus(OfferStatus.SOLD_OUT);
                log.info("Offer {} ACTIVE → SOLD_OUT (qty = 0 by {})", offer.getId(), userEmail);
            }
        }

        if (datesChanged && offer.getStatus() == OfferStatus.EXPIRED) {
            boolean startValid = newStart != null && newStart.isAfter(LocalDateTime.now());
            boolean endValid   = newEnd   != null && newEnd.isAfter(LocalDateTime.now());
            if (startValid && endValid) {
                int currentQty = dto.getQuantityAvailable() != null
                        ? dto.getQuantityAvailable() : offer.getQuantityAvailable();
                if (currentQty > 0) {
                    offer.setStatus(OfferStatus.ACTIVE);
                    log.info("Offer {} EXPIRED → ACTIVE (dates updated by {})", offer.getId(), userEmail);
                } else {
                    offer.setStatus(OfferStatus.SOLD_OUT);
                    log.info("Offer {} EXPIRED → SOLD_OUT (dates updated, stock = 0, by {})",
                            offer.getId(), userEmail);
                }
            }
        }

        if (image != null && !image.isEmpty()) {
            String finalTitle       = dto.getTitle()       != null ? dto.getTitle()       : offer.getTitle();
            String finalDescription = dto.getDescription() != null ? dto.getDescription() : offer.getDescription();

            AIValidationResult validationResult = validateImageWithNewAI(image, finalTitle, finalDescription);

            if (!validationResult.isValid())
                throw new IllegalArgumentException(validationResult.getMessage());

            if (offer.getImageUrl() != null)
                cloudinaryService.deleteImage(offer.getImageUrl());
            offer.setImageUrl(cloudinaryService.uploadImage(image));
        }

        log.info("✅ Offer #{} updated by {} ({})", id, userEmail, user.getRole());
        return mapToResponseDTO(offerRepository.save(offer));
    }

    // ──────────────────────────────────────────────
    // DELETE — VENDOR propriétaire ou ✅ ADMIN
    // ──────────────────────────────────────────────

    public void deleteOffer(Long id, String userEmail) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        User user = getUserOrThrow(userEmail);

        // ✅ Option A : VENDOR propriétaire OU ADMIN
        boolean isVendorOwner = user.getRole() == Role.VENDOR
                && offer.getVendor().getId().equals(user.getId());
        boolean isAdmin       = user.getRole() == Role.ADMIN;

        if (!isVendorOwner && !isAdmin)
            throw new UnauthorizedRoleException(
                    "You are not allowed to delete this offer. " +
                            "Only the owner vendor or an admin can delete it.");

        if (offer.getImageUrl() != null)
            cloudinaryService.deleteImage(offer.getImageUrl());

        offerRepository.delete(offer);
        log.info("🗑️ Offer #{} deleted by {} ({})", id, userEmail, user.getRole());
    }

    // ──────────────────────────────────────────────
    // EXPIRE OVERDUE OFFERS — OfferScheduler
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
    // ARCHIVE EXPIRED OFFERS — n8n (EXPIRED → ARCHIVED)
    // ──────────────────────────────────────────────

    @Transactional
    public ArchiveResultDTO archiveExpiredOffers() {
        List<Offer> toArchive = offerRepository.findByStatusList(OfferStatus.EXPIRED);

        if (toArchive.isEmpty()) {
            log.info("📦 No expired offers to archive.");
            return new ArchiveResultDTO(0, "No expired offers to archive.");
        }

        LocalDateTime now = LocalDateTime.now();
        log.info("📦 Archiving {} expired offer(s)…", toArchive.size());

        toArchive.forEach(offer -> {
            offer.setStatus(OfferStatus.ARCHIVED);
            offer.setArchivedAt(now);
            log.info("📦 Offer #{} '{}' → ARCHIVED", offer.getId(), offer.getTitle());
        });

        offerRepository.saveAll(toArchive);
        log.info("✅ {} offer(s) successfully archived.", toArchive.size());

        return new ArchiveResultDTO(
                toArchive.size(),
                toArchive.size() + " offer(s) archived successfully at " + now
        );
    }

    // ──────────────────────────────────────────────
    // DELETE OLD ARCHIVED OFFERS — n8n (> 7 jours)
    // ──────────────────────────────────────────────

    @Transactional
    public DeleteResultDTO deleteOldArchivedOffers() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(7);
        List<Offer> toDelete = offerRepository.findOldArchivedOffers(cutoff);

        if (toDelete.isEmpty()) {
            log.info("🗑️ No archived offers older than 7 days.");
            return new DeleteResultDTO(0, "No archived offers to delete.");
        }

        log.info("🗑️ Deleting {} old archived offer(s)…", toDelete.size());

        toDelete.forEach(offer -> {
            if (offer.getImageUrl() != null) {
                try {
                    cloudinaryService.deleteImage(offer.getImageUrl());
                    log.info("🖼️ Image deleted for offer #{}", offer.getId());
                } catch (Exception e) {
                    log.warn("⚠️ Failed to delete image for offer #{}: {}", offer.getId(), e.getMessage());
                }
            }
            log.info("🗑️ Deleting offer #{} '{}' (archived: {})",
                    offer.getId(), offer.getTitle(), offer.getArchivedAt());
        });

        offerRepository.deleteAll(toDelete);
        log.info("✅ {} old archived offer(s) permanently deleted.", toDelete.size());

        return new DeleteResultDTO(
                toDelete.size(),
                toDelete.size() + " offer(s) permanently deleted (archived before " + cutoff + ")"
        );
    }

    // ──────────────────────────────────────────────
    // AI VALIDATION — ResNet50 + CLIP
    // ──────────────────────────────────────────────

    private AIValidationResult validateImageWithNewAI(MultipartFile image, String title, String description) {
        try {
            byte[] imageBytes = image.getBytes();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            ByteArrayResource imageResource = new ByteArrayResource(imageBytes) {
                @Override
                public String getFilename() { return image.getOriginalFilename(); }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("image", imageResource);
            body.add("description", title + " " + description);

            HttpEntity<MultiValueMap<String, Object>> request = new HttpEntity<>(body, headers);

            RestTemplate customRestTemplate = createRestTemplateWithTimeouts();

            ResponseEntity<Map> response = customRestTemplate.postForEntity(
                    aiValidationUrl, request, Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> result = response.getBody();

                Boolean isFoodResNet = (Boolean) result.get("is_food_resnet50");
                Boolean isFoodCLIP   = (Boolean) result.get("is_food_clip");
                Double  resNetProb   = (Double)  result.get("resnet50_food_probability");
                Double  clipScore    = (Double)  result.get("clip_similarity_score");

                log.info("🤖 AI Validation - ResNet50: {} (prob: {}), CLIP: {} (score: {})",
                        isFoodResNet, resNetProb, isFoodCLIP, clipScore);

                boolean isResNetValid = Boolean.TRUE.equals(isFoodResNet);
                boolean isCLIPValid   = Boolean.TRUE.equals(isFoodCLIP);

                if (isResNetValid && isCLIPValid) {
                    return AIValidationResult.valid(
                            String.format("✅ Image validée par les deux modèles AI (ResNet50: %.2f, CLIP: %.2f)",
                                    resNetProb != null ? resNetProb : 0,
                                    clipScore  != null ? clipScore  : 0));
                } else {
                    String reason;
                    if (!isResNetValid && !isCLIPValid) {
                        reason = "❌ L'image n'est pas reconnue comme alimentaire par les deux modèles AI. " +
                                "Veuillez uploader une image de nourriture qui correspond à la description.";
                    } else if (!isResNetValid) {
                        reason = String.format("❌ L'image n'est pas reconnue comme alimentaire (probabilité: %.2f). " +
                                        "Veuillez uploader une image de nourriture.",
                                resNetProb != null ? resNetProb : 0);
                    } else {
                        reason = String.format("❌ L'image ne correspond pas à la description (score: %.2f). " +
                                        "Veuillez uploader une image qui correspond à votre offre.",
                                clipScore != null ? clipScore : 0);
                    }
                    return AIValidationResult.invalid(reason);
                }
            }

            log.warn("⚠️ AI validation returned unexpected response → blocking.");
            return AIValidationResult.invalid("Service AI indisponible ou réponse invalide");

        } catch (IOException e) {
            log.error("❌ AI validation failed: {}", e.getMessage(), e);
            return AIValidationResult.invalid("Erreur lors de la validation AI: " + e.getMessage());
        } catch (Exception e) {
            log.error("❌ Unexpected error during AI validation: {}", e.getMessage(), e);
            return AIValidationResult.invalid("Erreur inattendue lors de la validation AI");
        }
    }

    private DetailedClassificationResult classifyImageInDetail(MultipartFile image) {
        try {
            byte[] imageBytes = image.getBytes();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            ByteArrayResource imageResource = new ByteArrayResource(imageBytes) {
                @Override
                public String getFilename() { return image.getOriginalFilename(); }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("image", imageResource);

            HttpEntity<MultiValueMap<String, Object>> request = new HttpEntity<>(body, headers);

            RestTemplate customRestTemplate = createRestTemplateWithTimeouts();

            ResponseEntity<Map> response = customRestTemplate.postForEntity(
                    aiClassifierUrl, request, Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> result = response.getBody();
                Boolean isFood = (Boolean) result.get("is_food");
                List<Map<String, Object>> topPredictions =
                        (List<Map<String, Object>>) result.get("top_predictions");

                log.info("🔍 Detailed classification - is_food: {}, top: {}", isFood, topPredictions);
                return new DetailedClassificationResult(isFood, topPredictions);
            }

            return new DetailedClassificationResult(false, null);

        } catch (Exception e) {
            log.error("❌ Detailed classification failed: {}", e.getMessage(), e);
            return new DetailedClassificationResult(false, null);
        }
    }

    private RestTemplate createRestTemplateWithTimeouts() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectionTimeout);
        factory.setReadTimeout(readTimeout);
        return new RestTemplate(factory);
    }

    // ──────────────────────────────────────────────
    // HELPERS
    // ──────────────────────────────────────────────

    private User getUserOrThrow(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + email));
    }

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

    // ──────────────────────────────────────────────
    // CLASSES INTERNES
    // ──────────────────────────────────────────────

    private static class AIValidationResult {
        private final boolean valid;
        private final String  message;

        private AIValidationResult(boolean valid, String message) {
            this.valid   = valid;
            this.message = message;
        }

        public static AIValidationResult valid(String message) {
            return new AIValidationResult(true, message);
        }

        public static AIValidationResult invalid(String message) {
            return new AIValidationResult(false, message);
        }

        public boolean isValid()    { return valid; }
        public String  getMessage() { return message; }

        @Override
        public String toString() {
            return "AIValidationResult{valid=" + valid + ", message='" + message + "'}";
        }
    }

    private static class DetailedClassificationResult {
        private final boolean                   isFood;
        private final List<Map<String, Object>> topPredictions;

        public DetailedClassificationResult(boolean isFood, List<Map<String, Object>> topPredictions) {
            this.isFood         = isFood;
            this.topPredictions = topPredictions;
        }

        public boolean                   isFood()             { return isFood; }
        public List<Map<String, Object>> getTopPredictions()  { return topPredictions; }
    }

    // ──────────────────────────────────────────────
    // DTOs réponses n8n
    // ──────────────────────────────────────────────

    public record ArchiveResultDTO(int count, String message) {}
    public record DeleteResultDTO(int count, String message)  {}
}