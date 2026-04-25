package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.PaymentRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReservationRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliveryService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.PaymentService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.ReservationService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.SmsService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationPageResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationRequestDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationResponseDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationStatusEventDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.ReservationUpdateDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import com.beforeitgoes.backend.events.ReservationCreatedEvent;


@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ReservationServiceImpl implements ReservationService {

    private final ReservationRepository reservationRepository;
    private final UserRepository        userRepository;
    private final OfferRepository       offerRepository;
    private final PaymentRepository     paymentRepository;
    private final DeliveryRepository    deliveryRepository;
    private final PaymentService        paymentService;
    private final DeliveryService       deliveryService;
    private final SmsService              smsService;
    private final NotificationService     notificationService;
    private final SimpMessagingTemplate   messagingTemplate;
    private final ApplicationEventPublisher eventPublisher;

    private static final DateTimeFormatter SMS_DATE_FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    // ──────────────────────────────────────────────
    // ✅ CREATE — statut selon type de paiement
    // CASH  → PENDING
    // CARD  → CONFIRMED (paiement déjà effectué)
    // ──────────────────────────────────────────────

    @Override
    public ReservationResponseDTO createReservation(ReservationRequestDTO dto, String userEmail) {

        User user = findUserOrThrow(userEmail);

        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException(
                    "Only CLIENT users can make a reservation. User " +
                            userEmail + " has role: " + user.getRole());

        Offer offer = offerRepository.findById(dto.getOfferId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Offer not found with id: " + dto.getOfferId()));

        if (offer.getQuantityAvailable() < dto.getQuantity())
            throw new IllegalArgumentException(
                    "Requested quantity (" + dto.getQuantity() +
                            ") exceeds available quantity (" + offer.getQuantityAvailable() + ")");

        if (dto.getPickupTime() != null) {
            LocalDateTime pickupTime = dto.getPickupTime();
            if (pickupTime.isBefore(offer.getPickupStartTime()) ||
                    pickupTime.isAfter(offer.getPickupEndTime()))
                throw new IllegalArgumentException(
                        "Pickup time " + pickupTime +
                                " is outside the offer's available window: " +
                                offer.getPickupStartTime() + " → " + offer.getPickupEndTime());
        }

        double totalPrice = offer.getDiscountedPrice() * dto.getQuantity();

        // ── Réduire le stock ──────────────────────
        offer.setQuantityAvailable(offer.getQuantityAvailable() - dto.getQuantity());
        if (offer.getQuantityAvailable() == 0) {
            offer.setStatus(OfferStatus.SOLD_OUT);
            log.info("Offer {} is now SOLD_OUT after reservation by {}", offer.getId(), userEmail);
        }
        offerRepository.save(offer);

        // ✅ Statut selon le type de paiement fourni dans le DTO
        // CARD → CONFIRMED (paiement Stripe déjà effectué avant la création)
        // CASH → PENDING   (paiement à la collecte)
        // null → PENDING   (comportement par défaut)
        ReservationStatus initialStatus = ReservationStatus.PENDING;
        if (dto.getPaymentMethod() != null &&
                dto.getPaymentMethod().equalsIgnoreCase("CARD")) {
            initialStatus = ReservationStatus.CONFIRMED;
            log.info("💳 CARD payment — reservation created with CONFIRMED status");
        } else {
            log.info("💵 CASH payment — reservation created with PENDING status");
        }

        // ── Créer la réservation ──────────────────
        Reservation reservation = Reservation.builder()
                .user(user).offer(offer)
                .quantity(dto.getQuantity())
                .totalPrice(totalPrice)
                .pickupTime(dto.getPickupTime())
                .status(initialStatus)
                .deliveryLat(dto.getDestLat())
                .deliveryLng(dto.getDestLng())
                .reservationDate(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Reservation saved = reservationRepository.save(reservation);

        // ✅ SMS asynchrone au VENDOR
        sendReservationSmsToVendor(saved);

        // ✅ Notification WebSocket temps réel au VENDOR
        // 🔥 FIX : notification hors transaction
        eventPublisher.publishEvent(
                new ReservationCreatedEvent(saved.getId())
        );

        autoAssignDeliveryIfConfirmed(saved);

        return mapToResponseDTO(saved);
    }

    // ──────────────────────────────────────────────
    // ✅ SMS VENDOR — création réservation
    // ──────────────────────────────────────────────

    private void sendReservationSmsToVendor(Reservation reservation) {
        try {
            User vendor = reservation.getOffer().getVendor();

            if (vendor.getPhone() == null || vendor.getPhone().isBlank()) {
                log.warn("Vendor {} has no phone number — SMS skipped.", vendor.getEmail());
                return;
            }

            String pickupTimeFormatted = reservation.getPickupTime() != null
                    ? reservation.getPickupTime().format(SMS_DATE_FMT)
                    : "Not specified";

            String message = String.format(
                    "🛒 New Reservation #%d!\n" +
                            "Offer: %s\n" +
                            "Client: %s\n" +
                            "Qty: %d | Total: €%.2f\n" +
                            "Pickup: %s\n" +
                            "Check your dashboard for details.",
                    reservation.getId(),
                    reservation.getOffer().getTitle(),
                    reservation.getUser().getFullName(),
                    reservation.getQuantity(),
                    reservation.getTotalPrice(),
                    pickupTimeFormatted
            );

            smsService.sendSms(vendor.getPhone(), message);

        } catch (Exception e) {
            log.error("Failed to trigger SMS for reservation {}: {}",
                    reservation.getId(), e.getMessage());
        }
    }

    // ──────────────────────────────────────────────
    // ✅ WHATSAPP CLIENT — confirmation réservation
    // ──────────────────────────────────────────────

    private void sendConfirmationWhatsAppToClient(Reservation reservation) {
        try {
            User client = reservation.getUser();

            if (client.getPhone() == null || client.getPhone().isBlank()) {
                log.warn("Client {} has no phone number — WhatsApp skipped.", client.getEmail());
                return;
            }

            String pickupTimeFormatted = reservation.getPickupTime() != null
                    ? reservation.getPickupTime().format(SMS_DATE_FMT)
                    : "Not specified";

            String message = String.format(
                    "✅ Your reservation is CONFIRMED!\n\n" +
                            "📋 Reservation #%d\n" +
                            "🛍️ Offer: %s\n" +
                            "🏪 Vendor: %s\n" +
                            "📦 Quantity: %d\n" +
                            "💰 Total: €%.2f\n" +
                            "⏰ Pickup: %s\n\n" +
                            "Please arrive on time. Enjoy your meal! 🌱",
                    reservation.getId(),
                    reservation.getOffer().getTitle(),
                    reservation.getOffer().getVendor().getFullName(),
                    reservation.getQuantity(),
                    reservation.getTotalPrice(),
                    pickupTimeFormatted
            );

            smsService.sendWhatsApp(client.getPhone(), message);

        } catch (Exception e) {
            log.error("Failed to trigger WhatsApp for reservation {}: {}",
                    reservation.getId(), e.getMessage());
        }
    }

    // ──────────────────────────────────────────────
    // READ ALL
    // ──────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<ReservationResponseDTO> getAllReservations() {
        try {
            List<ReservationResponseDTO> reservations = reservationRepository.findAll().stream()
                    .map(this::mapToResponseDTO)
                    .collect(Collectors.toList());
            log.info("Loaded {} reservations", reservations.size());
            return reservations;
        } catch (Exception e) {
            log.error("Error loading all reservations", e);
            throw new RuntimeException("Failed to load reservations", e);
        }
    }

    // ──────────────────────────────────────────────
    // READ BY ID — internal (no ownership check)
    // ──────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public ReservationResponseDTO getReservationById(Long id) {
        return mapToResponseDTO(findReservationOrThrow(id));
    }

    // ──────────────────────────────────────────────
    // READ BY ID — client-facing (ownership enforced)
    // ──────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public ReservationResponseDTO getReservationById(Long id, String userEmail) {
        Reservation reservation = findReservationOrThrow(id);
        assertOwnership(reservation, userEmail);
        return mapToResponseDTO(reservation);
    }

    // ──────────────────────────────────────────────
    // GET MY RESERVATIONS — CLIENT paginé
    // ──────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public ReservationPageResponseDTO getMyReservations(
            String userEmail, String search, ReservationStatus status,
            int page, int size) {
        try {
            User user = findUserOrThrow(userEmail);
            if (user.getRole() != Role.CLIENT)
                throw new UnauthorizedRoleException("Only CLIENT users can access their reservations.");

            Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
            Page<Reservation> resPage;

            boolean hasSearch = search != null && !search.isBlank();
            boolean hasStatus = status != null;

            if (hasSearch && hasStatus)
                resPage = reservationRepository.findByUserIdAndStatusAndSearch(
                        user.getId(), status, search.trim(), pageable);
            else if (hasSearch)
                resPage = reservationRepository.findByUserIdAndSearch(
                        user.getId(), search.trim(), pageable);
            else if (hasStatus)
                resPage = reservationRepository.findByUserIdAndStatus(
                        user.getId(), status, pageable);
            else
                resPage = reservationRepository.findByUserId(user.getId(), pageable);

            ReservationPageResponseDTO response = buildPageResponse(resPage);
            log.info("Loaded {} reservations for client {} (page={}, size={})",
                    response.getContent().size(), userEmail, page, size);
            return response;
        } catch (Exception e) {
            log.error("Error loading reservations for client {}", userEmail, e);
            throw new RuntimeException("Failed to load reservations", e);
        }
    }

    // ──────────────────────────────────────────────
    // GET VENDOR RESERVATIONS — VENDOR paginé
    // ──────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public ReservationPageResponseDTO getReservationsForVendor(
            String vendorEmail, String search, ReservationStatus status,
            int page, int size) {
        try {
            User vendor = findUserOrThrow(vendorEmail);
            if (vendor.getRole() != Role.VENDOR)
                throw new UnauthorizedRoleException("Only VENDOR users can access vendor reservations.");

            Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
            Page<Reservation> resPage;

            boolean hasSearch = search != null && !search.isBlank();
            boolean hasStatus = status != null;

            if (hasSearch && hasStatus)
                resPage = reservationRepository.findByOfferVendorIdAndStatusAndSearch(
                        vendor.getId(), status, search.trim(), pageable);
            else if (hasSearch)
                resPage = reservationRepository.findByOfferVendorIdAndSearch(
                        vendor.getId(), search.trim(), pageable);
            else if (hasStatus)
                resPage = reservationRepository.findByOfferVendorIdAndStatus(
                        vendor.getId(), status, pageable);
            else
                resPage = reservationRepository.findByOfferVendorId(vendor.getId(), pageable);

            ReservationPageResponseDTO response = buildPageResponse(resPage);
            log.info("Loaded {} reservations for vendor {} (page={}, size={})",
                    response.getContent().size(), vendorEmail, page, size);
            return response;
        } catch (Exception e) {
            log.error("Error loading reservations for vendor {}", vendorEmail, e);
            throw new RuntimeException("Failed to load reservations", e);
        }
    }

    // ── Legacy non paginé ────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<ReservationResponseDTO> getMyReservationsList(String userEmail) {
        User user = findUserOrThrow(userEmail);
        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException("Only CLIENT users can access their reservations.");
        return reservationRepository.findByUserId(user.getId()).stream()
                .map(this::mapToResponseDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationResponseDTO> getReservationsForVendorList(String vendorEmail) {
        User vendor = findUserOrThrow(vendorEmail);
        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException("Only VENDOR users can access vendor reservations.");
        return reservationRepository.findByOfferVendorId(vendor.getId()).stream()
                .map(this::mapToResponseDTO).collect(Collectors.toList());
    }

    // ──────────────────────────────────────────────
    // UPDATE — CLIENT propriétaire uniquement
    // ──────────────────────────────────────────────

    @Override
    public ReservationResponseDTO updateReservation(Long id, ReservationUpdateDTO dto, String userEmail) {

        Reservation reservation = findReservationOrThrow(id);
        User user = findUserOrThrow(userEmail);

        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException("Only CLIENT users can update a reservation.");
        if (!reservation.getUser().getId().equals(user.getId()))
            throw new UnauthorizedRoleException("You can only update your own reservations.");
        if (reservation.getStatus() == ReservationStatus.CANCELLED ||
                reservation.getStatus() == ReservationStatus.COLLECTED ||
                reservation.getStatus() == ReservationStatus.EXPIRED)
            throw new IllegalStateException(
                    "Cannot update a reservation with status: " + reservation.getStatus());

        if (dto.getQuantity() != null) {
            int diff  = dto.getQuantity() - reservation.getQuantity();
            Offer offer = reservation.getOffer();
            if (diff > 0 && offer.getQuantityAvailable() < diff)
                throw new IllegalArgumentException(
                        "Not enough stock. Need " + diff + ", available: " + offer.getQuantityAvailable());
            offer.setQuantityAvailable(offer.getQuantityAvailable() - diff);
            updateOfferStatusAfterStockChange(offer);
            offerRepository.save(offer);
            reservation.setQuantity(dto.getQuantity());
            reservation.setTotalPrice(offer.getDiscountedPrice() * dto.getQuantity());
        }

        if (dto.getPickupTime() != null) {
            Offer offer = reservation.getOffer();
            LocalDateTime pickupTime = dto.getPickupTime();
            if (pickupTime.isBefore(offer.getPickupStartTime()) ||
                    pickupTime.isAfter(offer.getPickupEndTime()))
                throw new IllegalArgumentException("New pickup time is outside the offer's available window.");
            reservation.setPickupTime(dto.getPickupTime());
        }

        reservation.setUpdatedAt(LocalDateTime.now());
        log.info("Reservation {} updated by client {}", id, userEmail);
        return mapToResponseDTO(reservationRepository.save(reservation));
    }

    // ──────────────────────────────────────────────
    // DELETE — CLIENT propriétaire uniquement
    // ──────────────────────────────────────────────

    @Override
    public void deleteReservation(Long id, String userEmail) {

        Reservation reservation = findReservationOrThrow(id);
        User user = findUserOrThrow(userEmail);

        if (user.getRole() != Role.CLIENT)
            throw new UnauthorizedRoleException("Only CLIENT users can delete a reservation.");
        if (!reservation.getUser().getId().equals(user.getId()))
            throw new UnauthorizedRoleException("You can only delete your own reservations.");
        if (reservation.getStatus() == ReservationStatus.COLLECTED)
            throw new IllegalStateException("Cannot delete a COLLECTED reservation.");

        if (reservation.getStatus() != ReservationStatus.CANCELLED &&
                reservation.getStatus() != ReservationStatus.EXPIRED)
            restoreStock(reservation);

        reservationRepository.delete(reservation);
        log.info("Reservation {} deleted by client {}", id, userEmail);
    }

    // ──────────────────────────────────────────────
    // CONFIRM — VENDOR + WhatsApp + Notif WebSocket
    // ──────────────────────────────────────────────

    @Override
    public ReservationResponseDTO confirmReservation(Long reservationId, String vendorEmail) {

        Reservation reservation = findReservationOrThrow(reservationId);
        User vendor = findUserOrThrow(vendorEmail);

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException("Only VENDOR users can confirm a reservation.");
        if (!reservation.getOffer().getVendor().getId().equals(vendor.getId()))
            throw new UnauthorizedRoleException("You can only confirm reservations on your own offers.");
        if (reservation.getStatus() != ReservationStatus.PENDING)
            throw new IllegalStateException(
                    "Only PENDING reservations can be confirmed. Current: " + reservation.getStatus());

        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setUpdatedAt(LocalDateTime.now());
        Reservation saved = reservationRepository.save(reservation);

        log.info("Reservation {} confirmed by vendor {}", reservationId, vendorEmail);

        sendConfirmationWhatsAppToClient(saved);
        try {
            notificationService.notifyClientReservationConfirmed(saved);
        } catch (Exception e) {
            log.warn("Client confirmation notification skipped for reservation #{}: {}", saved.getId(), e.getMessage());
        }
        try {
            broadcastStatusChange(saved, "Your reservation has been confirmed!");
        } catch (Exception e) {
            log.warn("WS broadcast skipped for reservation #{}: {}", saved.getId(), e.getMessage());
        }
        autoAssignDeliveryIfConfirmed(saved);

        return mapToResponseDTO(saved);
    }

    // ──────────────────────────────────────────────
    // CANCEL — CLIENT ou VENDOR + Notif WebSocket
    // ──────────────────────────────────────────────

    @Override
    public ReservationResponseDTO cancelReservation(Long reservationId, String userEmail) {

        Reservation reservation = findReservationOrThrow(reservationId);
        User user = findUserOrThrow(userEmail);

        if (user.getRole() == Role.CLIENT) {
            if (!reservation.getUser().getId().equals(user.getId()))
                throw new UnauthorizedRoleException("You can only cancel your own reservations.");
            if (reservation.getStatus() != ReservationStatus.PENDING &&
                    reservation.getStatus() != ReservationStatus.CONFIRMED)
                throw new IllegalStateException(
                        "Reservation can only be cancelled when PENDING or CONFIRMED. Current: " +
                                reservation.getStatus());
        } else if (user.getRole() == Role.VENDOR) {
            if (!reservation.getOffer().getVendor().getId().equals(user.getId()))
                throw new UnauthorizedRoleException("You can only cancel reservations on your own offers.");
            if (reservation.getStatus() == ReservationStatus.CANCELLED ||
                    reservation.getStatus() == ReservationStatus.COLLECTED ||
                    reservation.getStatus() == ReservationStatus.EXPIRED)
                throw new IllegalStateException(
                        "Cannot cancel a reservation with status: " + reservation.getStatus());
        } else {
            throw new UnauthorizedRoleException("Unauthorized to cancel this reservation.");
        }

        restoreStock(reservation);
        reservation.setStatus(ReservationStatus.CANCELLED);
        reservation.setUpdatedAt(LocalDateTime.now());
        Reservation saved = reservationRepository.save(reservation);

        log.info("Reservation {} cancelled by {}", reservationId, userEmail);

        if (user.getRole() == Role.VENDOR) {
            try {
                notificationService.notifyClientReservationCancelled(saved);
            } catch (Exception e) {
                log.warn("Cancellation notification skipped for reservation #{}: {}", saved.getId(), e.getMessage());
            }
        }
        try {
            broadcastStatusChange(saved, "Your reservation has been cancelled.");
        } catch (Exception e) {
            log.warn("WS broadcast skipped for reservation #{}: {}", saved.getId(), e.getMessage());
        }

        return mapToResponseDTO(saved);
    }

    // ──────────────────────────────────────────────
    // COLLECT — VENDOR + vérification paiement CARD
    // ──────────────────────────────────────────────

    @Override
    public ReservationResponseDTO collectReservation(Long reservationId, String vendorEmail) {

        Reservation reservation = findReservationOrThrow(reservationId);
        User vendor = findUserOrThrow(vendorEmail);

        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException("Only VENDOR users can mark a reservation as collected.");
        if (!reservation.getOffer().getVendor().getId().equals(vendor.getId()))
            throw new UnauthorizedRoleException("You can only collect reservations on your own offers.");
        if (reservation.getStatus() != ReservationStatus.CONFIRMED)
            throw new IllegalStateException(
                    "Only CONFIRMED reservations can be collected. Current: " + reservation.getStatus());

        // ✅ Vérification paiement avant collecte
        paymentRepository.findByReservationId(reservationId).ifPresent(payment -> {

            // CARD → doit être PAID avant collecte
            if (payment.getPaymentMethod() == PaymentMethod.CARD
                    && payment.getPaymentStatus() != PaymentStatus.PAID) {
                throw new IllegalStateException(
                        "Cannot collect reservation #" + reservationId +
                                ": card payment is not PAID yet. Current status: " + payment.getPaymentStatus());
            }

            // CASH → marquer automatiquement comme PAID à la collecte
            if (payment.getPaymentMethod() == PaymentMethod.CASH
                    && payment.getPaymentStatus() == PaymentStatus.PENDING) {
                paymentService.markCashPaymentAsPaid(reservationId);
                log.info("💵 Cash payment auto-marked as PAID for reservation #{}", reservationId);
            }
        });

        reservation.setStatus(ReservationStatus.COLLECTED);
        reservation.setUpdatedAt(LocalDateTime.now());
        Reservation saved = reservationRepository.save(reservation);

        log.info("Reservation {} marked as COLLECTED by vendor {}", reservationId, vendorEmail);

        try {
            notificationService.notifyClientReservationCollected(saved);
        } catch (Exception e) {
            log.warn("Collected notification skipped for reservation #{}: {}", saved.getId(), e.getMessage());
        }
        try {
            broadcastStatusChange(saved, "Your reservation has been collected!");
        } catch (Exception e) {
            log.warn("WS broadcast skipped for reservation #{}: {}", saved.getId(), e.getMessage());
        }

        return mapToResponseDTO(saved);
    }

    // ──────────────────────────────────────────────
    // EXPIRE — Scheduler
    // ──────────────────────────────────────────────

    @Override
    public void expireOverdueReservations() {
        List<Reservation> toExpire = reservationRepository
                .findByStatusAndPickupTimeBefore(ReservationStatus.CONFIRMED, LocalDateTime.now());

        if (!toExpire.isEmpty()) {
            log.info("Expiring {} overdue reservations…", toExpire.size());
            toExpire.forEach(r -> {
                restoreStock(r);
                r.setStatus(ReservationStatus.EXPIRED);
                r.setUpdatedAt(LocalDateTime.now());

                Offer offer = r.getOffer();
                if (offer.getPickupEndTime().isBefore(LocalDateTime.now())
                        && offer.getStatus() == OfferStatus.ACTIVE) {
                    offer.setStatus(OfferStatus.EXPIRED);
                    offerRepository.save(offer);
                }
            });
            reservationRepository.saveAll(toExpire);
        }

        offerRepository.findByStatusAndPickupEndTimeBefore(OfferStatus.ACTIVE, LocalDateTime.now())
                .forEach(offer -> {
                    offer.setStatus(OfferStatus.EXPIRED);
                    offerRepository.save(offer);
                });
    }

    // ──────────────────────────────────────────────
    // HELPERS
    // ──────────────────────────────────────────────

    private Reservation findReservationOrThrow(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found with id: " + id));
    }

    private User findUserOrThrow(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + email));
    }

    /**
     * Verifies that the authenticated user owns the reservation.
     * Throws UnauthorizedRoleException (→ HTTP 403) if not.
     * Used by all client-facing endpoints that accept a reservationId.
     */
    private void assertOwnership(Reservation reservation, String userEmail) {
        if (!reservation.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            log.warn("⛔ Ownership violation: user {} attempted to access reservation #{}",
                    userEmail, reservation.getId());
            throw new UnauthorizedRoleException(
                    "Access denied: reservation #" + reservation.getId() +
                    " does not belong to you.");
        }
    }

    // ── Public ownership guard (used by PaymentController) ──

    @Override
    @Transactional(readOnly = true)
    public void assertReservationOwnership(Long reservationId, String userEmail) {
        Reservation reservation = findReservationOrThrow(reservationId);
        assertOwnership(reservation, userEmail);
    }

    private void restoreStock(Reservation reservation) {
        Offer offer = reservation.getOffer();
        offer.setQuantityAvailable(offer.getQuantityAvailable() + reservation.getQuantity());
        if (offer.getStatus() == OfferStatus.SOLD_OUT && offer.getQuantityAvailable() > 0) {
            offer.setStatus(OfferStatus.ACTIVE);
            log.info("Offer {} is back to ACTIVE after stock restore", offer.getId());
        }
        offerRepository.save(offer);
    }

    private void updateOfferStatusAfterStockChange(Offer offer) {
        if (offer.getQuantityAvailable() == 0 && offer.getStatus() == OfferStatus.ACTIVE)
            offer.setStatus(OfferStatus.SOLD_OUT);
        else if (offer.getQuantityAvailable() > 0 && offer.getStatus() == OfferStatus.SOLD_OUT)
            offer.setStatus(OfferStatus.ACTIVE);
    }

    private void autoAssignDeliveryIfConfirmed(Reservation reservation) {
        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            return;
        }

        try {
            deliveryService.assignerAutomatiquement(reservation.getId());
        } catch (Exception e) {
            log.warn("Auto delivery assignment skipped for reservation #{}: {}",
                    reservation.getId(), e.getMessage());
        }
    }

    private ReservationPageResponseDTO buildPageResponse(Page<Reservation> page) {
        return ReservationPageResponseDTO.builder()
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

    private ReservationResponseDTO mapToResponseDTO(Reservation r) {

        String paymentStatus = null;
        String paymentMethod = null;

        var paymentOpt = paymentRepository.findByReservationId(r.getId());
        if (paymentOpt.isPresent()) {
            var payment = paymentOpt.get();
            paymentStatus = payment.getPaymentStatus().name();  // PENDING | PAID | FAILED
            paymentMethod = payment.getPaymentMethod().name();  // CASH | CARD
        }

        Long deliveryId = null;
        String deliveryStatus = null;

        var activeDeliveries = deliveryRepository.findActiveByReservationIdOrderByCreatedAtDesc(r.getId());
        var deliveryOpt = !activeDeliveries.isEmpty()
                ? java.util.Optional.of(activeDeliveries.get(0))
                : deliveryRepository.findFirstByReservationIdOrderByCreatedAtDesc(r.getId());
        if (deliveryOpt.isPresent()) {
            var delivery = deliveryOpt.get();
            deliveryId = delivery.getId();
            deliveryStatus = delivery.getStatus() != null ? delivery.getStatus().name() : null;
        }

        return ReservationResponseDTO.builder()
                .id(r.getId())
                .quantity(r.getQuantity())
                .totalPrice(r.getTotalPrice())
                .reservationDate(r.getReservationDate())
                .pickupTime(r.getPickupTime())
                .status(r.getStatus())
                .userId(r.getUser() != null ? r.getUser().getId() : null)
                .userName(r.getUser() != null ? r.getUser().getFullName() : null)
                .offerId(r.getOffer() != null ? r.getOffer().getId() : null)
                .offerTitle(r.getOffer() != null ? r.getOffer().getTitle() : null)
                .offerDiscountedPrice(r.getOffer() != null ? r.getOffer().getDiscountedPrice() : null)
                .offerPickupStartTime(r.getOffer() != null ? r.getOffer().getPickupStartTime() : null)
                .offerPickupEndTime(r.getOffer() != null ? r.getOffer().getPickupEndTime() : null)
                .paymentStatus(paymentStatus)
                .paymentMethod(paymentMethod)
                .deliveryId(deliveryId)
                .deliveryStatus(deliveryStatus)
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }

    // ── WebSocket : broadcaster le changement de statut au client ──────────────

    private void broadcastStatusChange(Reservation reservation, String message) {
        String clientEmail = reservation.getUser().getEmail();

        ReservationStatusEventDTO event = ReservationStatusEventDTO.builder()
                .reservationId(reservation.getId())
                .newStatus(reservation.getStatus())
                .offerTitle(reservation.getOffer().getTitle())
                .message(message)
                .timestamp(LocalDateTime.now())
                .build();

        // Envoi sur la queue privée du client : /user/{email}/queue/reservation-status
        messagingTemplate.convertAndSendToUser(
                clientEmail,
                "/queue/reservation-status",
                event
        );

        log.info("📡 WS broadcast reservation #{} → {} to user {}",
                reservation.getId(), reservation.getStatus(), clientEmail);
    }
}
