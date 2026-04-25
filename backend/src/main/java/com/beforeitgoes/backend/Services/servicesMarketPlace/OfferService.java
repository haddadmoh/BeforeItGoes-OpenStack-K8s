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
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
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
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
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
    private final JavaMailSender      mailSender;

    @Value("${beforeitgoes.mail.from}")
    private String mailFrom;

    @Value("${ai.validation.url:http://localhost:8000/validate-food-advanced}")
    private String aiValidationUrl;

    @Value("${ai.classifier.url:http://localhost:8000/classify-detailed}")
    private String aiClassifierUrl;

    @Value("${ai.connection.timeout:20000}")
    private int connectionTimeout;

    @Value("${ai.read.timeout:20000}")
    private int readTimeout;

    // ── Seuil offre faible ────────────────────────────────
    private static final double WEAK_DISCOUNT_THRESHOLD = 20.0;

    // ──────────────────────────────────────────────
    // CREATE — VENDOR ou ADMIN
    // ──────────────────────────────────────────────

    public OfferResponseDTO createOffer(String userEmail, OfferRequestDTO dto, MultipartFile image) {

        User user = getUserOrThrow(userEmail);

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
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferPageResponseDTO getAllOffers(String search, OfferStatus status,
                                             int page, int size, String userEmail) {

        User user = getUserOrThrow(userEmail);

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Offer> offerPage;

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
    // READ MY OFFERS — VENDOR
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
    // READ BY ID
    // ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public OfferResponseDTO getOfferById(Long id) {
        return mapToResponseDTO(offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id)));
    }

    // ──────────────────────────────────────────────
    // UPDATE — VENDOR propriétaire ou ADMIN
    // ──────────────────────────────────────────────

    public OfferResponseDTO updateOffer(Long id, String userEmail,
                                        OfferUpdateDTO dto, MultipartFile image) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        User user = getUserOrThrow(userEmail);

        boolean isVendorOwner = user.getRole() == Role.VENDOR
                && offer.getVendor().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isVendorOwner && !isAdmin)
            throw new UnauthorizedRoleException(
                    "You are not allowed to update this offer. " +
                            "Only the owner vendor or an admin can update it.");

        LocalDateTime newStart = dto.getPickupStartTime() != null
                ? dto.getPickupStartTime() : offer.getPickupStartTime();
        LocalDateTime newEnd = dto.getPickupEndTime() != null
                ? dto.getPickupEndTime() : offer.getPickupEndTime();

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
            boolean endValid = newEnd != null && newEnd.isAfter(LocalDateTime.now());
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
            String finalTitle = dto.getTitle() != null ? dto.getTitle() : offer.getTitle();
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
    // DELETE — VENDOR propriétaire ou ADMIN
    // ──────────────────────────────────────────────

    public void deleteOffer(Long id, String userEmail) {

        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offre introuvable avec l'id : " + id));

        User user = getUserOrThrow(userEmail);

        boolean isVendorOwner = user.getRole() == Role.VENDOR
                && offer.getVendor().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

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
    // ✅ EXPIRE OVERDUE OFFERS — OfferScheduler
    //    ACTIVE → EXPIRED
    //    + email si discount < 20%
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

        for (Offer offer : toExpire) {

            // ✅ Passer en EXPIRED
            offer.setStatus(OfferStatus.EXPIRED);
            log.info("✅ Offer #{} '{}' → EXPIRED (pickupEndTime: {})",
                    offer.getId(), offer.getTitle(), offer.getPickupEndTime());

            // ✅ Vérifier si c'est une offre faible (discount < 20%)
            //    Si oui → envoyer email au vendor immédiatement
            double discount = computeDiscount(offer);
            if (discount < WEAK_DISCOUNT_THRESHOLD) {
                log.info("⚠️ Offer #{} is weak (discount: {}%) → notifying vendor...",
                        offer.getId(), discount);
                sendWeakOfferEmail(offer, discount);
            }
        }

        offerRepository.saveAll(toExpire);
        log.info("✅ {} offer(s) successfully marked as EXPIRED.", toExpire.size());
    }

    // ──────────────────────────────────────────────
    // ARCHIVE EXPIRED — n8n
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
    // DELETE OLD ARCHIVED — n8n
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
    // ✅ EMAIL — Offre faible notifiée au vendor
    // ──────────────────────────────────────────────

    private void sendWeakOfferEmail(Offer offer, double discount) {
        try {
            String vendorEmail = offer.getVendor().getEmail();
            String vendorName  = offer.getVendor().getFullName();

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(mailFrom);
            helper.setTo(vendorEmail);
            helper.setSubject("⚠️ Your offer has expired — tips to improve next time");
            helper.setText(buildWeakOfferEmailBody(vendorName, offer, discount), true);

            mailSender.send(message);

            log.info("📧 Weak offer email sent to '{}' for offer #{} '{}' (discount: {}%)",
                    vendorEmail, offer.getId(), offer.getTitle(), discount);

        } catch (MessagingException e) {
            // L'échec d'email ne bloque pas l'expiration des offres
            log.error("❌ Failed to send weak offer email for offer #{}: {}", offer.getId(), e.getMessage());
        }
    }

    // ──────────────────────────────────────────────
    // EMAIL BODY — HTML
    // ──────────────────────────────────────────────

    private String buildWeakOfferEmailBody(String vendorName, Offer offer, double discount) {

        String discountStr = String.format(java.util.Locale.US, "%.1f", discount);
        String title       = offer.getTitle() != null ? offer.getTitle() : "";

        return "<!DOCTYPE html>"
                + "<html lang=\"en\"><head>"
                + "<meta charset=\"UTF-8\"/>"
                + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1.0\"/>"
                + "<title>BeforeItGoes — Offer Performance</title>"
                + "</head>"
                + "<body style=\"margin:0;padding:0;background:#f0f2f5;font-family:'Segoe UI',Arial,sans-serif;\">"

                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f0f2f5;padding:40px 0;\">"
                + "<tr><td align=\"center\">"
                + "<table width=\"600\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:600px;width:100%;\">"

                // ── HEADER ───────────────────────────────────────────
                + "<tr>"
                + "<td style=\"background:linear-gradient(135deg,#1a1d27 0%,#2d3250 100%);border-radius:12px 12px 0 0;padding:36px 40px;text-align:center;\">"
                + "<div style=\"display:inline-block;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);border-radius:50px;padding:8px 20px;margin-bottom:20px;\">"
                + "<span style=\"color:#f59e0b;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;\">&#9888;&#65039; Performance Alert</span>"
                + "</div>"
                + "<div style=\"font-size:32px;font-weight:800;color:#ffffff;line-height:1.2;margin-bottom:8px;\">Your offer has expired</div>"
                + "<div style=\"font-size:15px;color:#94a3b8;margin-top:8px;\">Here's what happened and how to do better next time</div>"
                + "</td>"
                + "</tr>"

                // ── BODY ─────────────────────────────────────────────
                + "<tr>"
                + "<td style=\"background:#ffffff;padding:40px;\">"

                // Greeting
                + "<p style=\"font-size:16px;color:#1e293b;margin:0 0 24px 0;\">Hello <strong>" + vendorName + "</strong>,</p>"
                + "<p style=\"font-size:15px;color:#475569;margin:0 0 32px 0;line-height:1.7;\">"
                + "Your offer <strong style=\"color:#1e293b;\">&quot;" + title + "&quot;</strong> has just expired without reaching its full potential. "
                + "We noticed some areas where small improvements could make a big difference."
                + "</p>"

                // Discount card
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#fffbeb;border:1px solid #fde68a;border-radius:10px;margin-bottom:32px;\">"
                + "<tr><td style=\"padding:20px 24px;\">"
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td width=\"48\" valign=\"top\">"
                + "<div style=\"width:44px;height:44px;background:#fef3c7;border-radius:10px;text-align:center;line-height:44px;font-size:22px;\">&#128201;</div>"
                + "</td>"
                + "<td style=\"padding-left:16px;\">"
                + "<div style=\"font-size:13px;color:#92400e;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;\">Discount Applied</div>"
                + "<div style=\"font-size:24px;font-weight:800;color:#b45309;\">" + discountStr + "%</div>"
                + "<div style=\"font-size:13px;color:#92400e;margin-top:2px;\">Below our recommended minimum of <strong>20%</strong></div>"
                + "</td>"
                + "<td align=\"right\" valign=\"middle\">"
                + "<div style=\"background:#f59e0b;color:#fff;font-size:12px;font-weight:700;padding:6px 14px;border-radius:20px;\">NEEDS IMPROVEMENT</div>"
                + "</td>"
                + "</tr></table>"
                + "</td></tr></table>"

                // Tips title
                + "<div style=\"font-size:17px;font-weight:700;color:#1e293b;margin-bottom:20px;\">&#128161; Tips to improve your next offer</div>"

                // Tip 1 — Discount (green)
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f8fafc;border-radius:10px;border-left:4px solid #22c55e;margin-bottom:12px;\">"
                + "<tr><td style=\"padding:16px 20px;\"><table cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td style=\"font-size:20px;padding-right:14px;\">&#127991;&#65039;</td>"
                + "<td><div style=\"font-size:14px;font-weight:700;color:#1e293b;\">Increase your discount</div>"
                + "<div style=\"font-size:13px;color:#64748b;margin-top:2px;\">Aim for at least <strong>30%</strong> — customers are 3x more likely to purchase</div>"
                + "</td></tr></table></td></tr></table>"

                // Tip 2 — Description (blue)
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f8fafc;border-radius:10px;border-left:4px solid #3b82f6;margin-bottom:12px;\">"
                + "<tr><td style=\"padding:16px 20px;\"><table cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td style=\"font-size:20px;padding-right:14px;\">&#128221;</td>"
                + "<td><div style=\"font-size:14px;font-weight:700;color:#1e293b;\">Improve your description</div>"
                + "<div style=\"font-size:13px;color:#64748b;margin-top:2px;\">Be specific about what's included — ingredients, portions, freshness</div>"
                + "</td></tr></table></td></tr></table>"

                // Tip 3 — Images (amber)
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f8fafc;border-radius:10px;border-left:4px solid #f59e0b;margin-bottom:12px;\">"
                + "<tr><td style=\"padding:16px 20px;\"><table cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td style=\"font-size:20px;padding-right:14px;\">&#128247;</td>"
                + "<td><div style=\"font-size:14px;font-weight:700;color:#1e293b;\">Use better images</div>"
                + "<div style=\"font-size:13px;color:#64748b;margin-top:2px;\">Clear, bright and appetizing photos increase clicks significantly</div>"
                + "</td></tr></table></td></tr></table>"

                // Tip 4 — Quantity (purple)
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f8fafc;border-radius:10px;border-left:4px solid #8b5cf6;margin-bottom:12px;\">"
                + "<tr><td style=\"padding:16px 20px;\"><table cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td style=\"font-size:20px;padding-right:14px;\">&#128230;</td>"
                + "<td><div style=\"font-size:14px;font-weight:700;color:#1e293b;\">Increase quantity</div>"
                + "<div style=\"font-size:13px;color:#64748b;margin-top:2px;\">More items available means more visibility in our marketplace</div>"
                + "</td></tr></table></td></tr></table>"

                // Tip 5 — Pickup window (pink)
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#f8fafc;border-radius:10px;border-left:4px solid #ec4899;margin-bottom:32px;\">"
                + "<tr><td style=\"padding:16px 20px;\"><table cellpadding=\"0\" cellspacing=\"0\"><tr>"
                + "<td style=\"font-size:20px;padding-right:14px;\">&#9200;</td>"
                + "<td><div style=\"font-size:14px;font-weight:700;color:#1e293b;\">Extend your pickup window</div>"
                + "<div style=\"font-size:13px;color:#64748b;margin-top:2px;\">Give customers more flexibility with a wider time range</div>"
                + "</td></tr></table></td></tr></table>"

                // Stats banner
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:linear-gradient(135deg,#ecfdf5,#d1fae5);border-radius:10px;margin-bottom:32px;\">"
                + "<tr><td style=\"padding:20px 24px;text-align:center;\">"
                + "<div style=\"font-size:28px;font-weight:800;color:#059669;\">3x faster</div>"
                + "<div style=\"font-size:13px;color:#065f46;margin-top:4px;\">Offers with discount &ge; 30% sell significantly faster on BeforeItGoes</div>"
                + "</td></tr></table>"

                // CTA
                + "<table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\"><tr><td align=\"center\">"
                + "<a href=\"#\" style=\"display:inline-block;background:linear-gradient(135deg,#80b500,#5d8700);color:#ffffff;font-size:15px;font-weight:700;padding:16px 40px;border-radius:50px;text-decoration:none;letter-spacing:0.3px;\">"
                + "&#128640; &nbsp; Create a better offer now"
                + "</a>"
                + "</td></tr></table>"

                + "</td></tr>"

                // ── FOOTER ───────────────────────────────────────────
                + "<tr>"
                + "<td style=\"background:#f8fafc;border-radius:0 0 12px 12px;padding:28px 40px;text-align:center;border-top:1px solid #e2e8f0;\">"
                + "<div style=\"font-size:20px;font-weight:800;color:#80b500;margin-bottom:6px;\">BeforeItGoes</div>"
                + "<div style=\"font-size:13px;color:#94a3b8;line-height:1.6;\">"
                + "Reducing food waste together &#127807;<br/>"
                + "You received this email because one of your offers needs attention.<br/>"
                + "<span style=\"color:#cbd5e1;\">&copy; 2026 BeforeItGoes. All rights reserved.</span>"
                + "</div>"
                + "</td>"
                + "</tr>"

                + "</table>"
                + "</td></tr></table>"
                + "</body></html>";
    }

    // ──────────────────────────────────────────────
    // HELPER — calcul discount %
    // ──────────────────────────────────────────────

    private double computeDiscount(Offer offer) {
        if (offer.getOriginalPrice() == null || offer.getOriginalPrice() == 0) return 0.0;
        double raw = (offer.getOriginalPrice() - offer.getDiscountedPrice())
                / offer.getOriginalPrice() * 100.0;
        return Math.round(raw * 10.0) / 10.0;
    }

    // ──────────────────────────────────────────────
    // AI VALIDATION — ResNet50 + CLIP
    // ──────────────────────────────────────────────

    /**
     * Extracts a short, clean keyword phrase suitable for CLIP text encoding.
     *
     * CLIP's text encoder is trained on short natural-language captions like
     * "a photo of a pizza". Feeding it markdown, HTML, or long paragraphs causes
     * the tokenizer to either truncate silently or produce garbage embeddings,
     * which makes the cosine similarity score meaningless and can crash the model.
     *
     * Strategy (in order of preference):
     *  1. Use the offer title — it is already a short, human-readable label.
     *  2. If the title is blank, fall back to the first meaningful word of the
     *     description after stripping all markup.
     *  3. Hard-cap at 100 characters so the CLIP tokenizer never overflows.
     */
    private String buildClipDescription(String title, String description) {

        // ── Step 1: prefer the title ──────────────────────────────────────────
        if (title != null && !title.isBlank()) {
            return sanitizeForClip(title);
        }

        // ── Step 2: fall back to first keyword from description ───────────────
        if (description != null && !description.isBlank()) {
            String cleaned = sanitizeForClip(description);
            // Extract the first word as the primary keyword
            String[] words = cleaned.split("\\s+");
            if (words.length > 0 && !words[0].isBlank()) {
                return words[0].toLowerCase().replaceAll("[^a-z0-9]", "");
            }
        }

        // ── Step 3: generic fallback — CLIP still runs, ResNet50 decides ─────
        return "food";
    }

    /**
     * Strips markdown, image tags, HTML entities, and excess whitespace from a
     * string, then caps it at 100 characters.
     */
    private String sanitizeForClip(String input) {
        if (input == null) return "";
        return input
                .replaceAll("!\\[.*?\\]\\(.*?\\)", "")   // ![alt](url) — markdown images
                .replaceAll("<[^>]+>", "")                 // <any html tag>
                .replaceAll("#+\\s*", "")                  // ## headers
                .replaceAll("\\*+", "")                    // **bold** / *italic*
                .replaceAll("_{1,2}([^_]+)_{1,2}", "$1")  // __underline__ / _italic_
                .replaceAll("`[^`]*`", "")                 // `inline code`
                .replaceAll("\\[([^]]+)\\]\\([^)]+\\)", "$1") // [text](url) — keep text
                .replaceAll("\\n", " ")
                .replaceAll("\\s+", " ")
                .trim()
                .substring(0, Math.min(100, input.length()));
    }

    private AIValidationResult validateImageWithNewAI(MultipartFile image, String title, String description) {
        try {
            byte[] imageBytes = image.getBytes();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            ByteArrayResource imageResource = new ByteArrayResource(imageBytes) {
                @Override
                public String getFilename() { return image.getOriginalFilename(); }
            };

            // Build a clean, short description for CLIP — never send raw markdown
            String clipDescription = buildClipDescription(title, description);
            log.info("🤖 CLIP description sent: \"{}\"", clipDescription);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("image", imageResource);
            body.add("description", clipDescription);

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
                            String.format("✅ Image validée (ResNet50: %.2f, CLIP: %.2f)",
                                    resNetProb != null ? resNetProb : 0,
                                    clipScore  != null ? clipScore  : 0));
                } else {
                    String reason;
                    if (!isResNetValid && !isCLIPValid) {
                        reason = "❌ L'image n'est pas reconnue comme alimentaire par les deux modèles AI.";
                    } else if (!isResNetValid) {
                        reason = String.format("❌ L'image n'est pas reconnue comme alimentaire (probabilité: %.2f).",
                                resNetProb != null ? resNetProb : 0);
                    } else {
                        reason = String.format("❌ L'image ne correspond pas à la description (score: %.2f).",
                                clipScore != null ? clipScore : 0);
                    }
                    return AIValidationResult.invalid(reason);
                }
            }

            return AIValidationResult.invalid("Service AI indisponible ou réponse invalide");

        } catch (IOException e) {
            return AIValidationResult.invalid("Erreur lors de la validation AI: " + e.getMessage());
        } catch (Exception e) {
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
            ResponseEntity<Map> response = customRestTemplate.postForEntity(aiClassifierUrl, request, Map.class);
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> result = response.getBody();
                Boolean isFood = (Boolean) result.get("is_food");
                List<Map<String, Object>> topPredictions = (List<Map<String, Object>>) result.get("top_predictions");
                return new DetailedClassificationResult(isFood, topPredictions);
            }
            return new DetailedClassificationResult(false, null);
        } catch (Exception e) {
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

        User vendor = offer.getVendor();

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
                .vendorId(vendor != null ? vendor.getId() : null)
                .vendorName(vendor != null ? vendor.getFullName() : null)
                .vendorBadge(vendor != null ? vendor.getBadge() : null)
                .vendorSuccessRate(vendor != null ? vendor.getSuccessRate() : null)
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
            this.valid = valid; this.message = message;
        }
        public static AIValidationResult valid(String message)   { return new AIValidationResult(true, message);  }
        public static AIValidationResult invalid(String message) { return new AIValidationResult(false, message); }
        public boolean isValid()    { return valid;   }
        public String  getMessage() { return message; }
        @Override
        public String toString() { return "AIValidationResult{valid=" + valid + ", message='" + message + "'}"; }
    }

    private static class DetailedClassificationResult {
        private final boolean isFood;
        private final List<Map<String, Object>> topPredictions;
        public DetailedClassificationResult(boolean isFood, List<Map<String, Object>> topPredictions) {
            this.isFood = isFood; this.topPredictions = topPredictions;
        }
        public boolean isFood() { return isFood; }
        public List<Map<String, Object>> getTopPredictions() { return topPredictions; }
    }

    public record ArchiveResultDTO(int count, String message) {}
    public record DeleteResultDTO(int count, String message)  {}
}