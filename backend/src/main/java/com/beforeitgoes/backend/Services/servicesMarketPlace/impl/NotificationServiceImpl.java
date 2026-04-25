package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReservationRepository;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Delivery;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Notification;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.NotificationType;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Reservation;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.NotificationRepository;
import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;
import com.beforeitgoes.backend.dto.dtoMarketPlace.NotificationResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private final ReservationRepository reservationRepository;
    private final NotificationRepository notificationRepository;
    private final UserRepository         userRepository;
    private final SimpMessagingTemplate  messagingTemplate;

    private static final DateTimeFormatter FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    @Override
    public void createAndSend(Long recipientUserId, String message,
                              NotificationType type, Long reservationId) {

        User recipient = userRepository.findById(recipientUserId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + recipientUserId));

        Notification notification = Notification.builder()
                .user(recipient)
                .message(message)
                .type(type)
                .reservationId(reservationId)
                .isRead(false)
                .build();

        Notification saved = notificationRepository.save(notification);
        NotificationResponseDTO dto = mapToDTO(saved);

        messagingTemplate.convertAndSendToUser(
                recipient.getEmail(),
                "/queue/notifications",
                dto
        );

        log.info("🔔 Notification [{}] sent to {} (user #{})",
                type, recipient.getEmail(), recipientUserId);
    }

    @Override
    public void notifyVendorNewReservation(Reservation reservation) {
        User vendor = reservation.getOffer().getVendor();
        User client = reservation.getUser();
        String pickup = reservation.getPickupTime() != null
                ? reservation.getPickupTime().format(FMT) : "Not specified";

        String message = String.format(
                "🛒 New reservation #%d from %s\nOffer: %s | Qty: %d | Pickup: %s",
                reservation.getId(), client.getFullName(),
                reservation.getOffer().getTitle(), reservation.getQuantity(), pickup);

        createAndSend(vendor.getId(), message,
                NotificationType.RESERVATION_CREATED, reservation.getId());
    }

    @Override
    public void notifyClientReservationConfirmed(Reservation reservation) {
        User client = reservation.getUser();
        String pickup = reservation.getPickupTime() != null
                ? reservation.getPickupTime().format(FMT) : "Not specified";

        String message = String.format(
                "✅ Your reservation #%d has been CONFIRMED!\nOffer: %s | Pickup: %s",
                reservation.getId(), reservation.getOffer().getTitle(), pickup);

        createAndSend(client.getId(), message,
                NotificationType.RESERVATION_CONFIRMED, reservation.getId());
    }

    @Override
    public void notifyClientReservationCancelled(Reservation reservation) {
        User client = reservation.getUser();

        String message = String.format(
                "❌ Your reservation #%d has been CANCELLED.\nOffer: %s",
                reservation.getId(), reservation.getOffer().getTitle());

        createAndSend(client.getId(), message,
                NotificationType.RESERVATION_CANCELLED, reservation.getId());
    }

    @Override
    public void notifyClientReservationCollected(Reservation reservation) {
        User client = reservation.getUser();

        String message = String.format(
                "🎉 Reservation #%d marked as COLLECTED!\nOffer: %s — Thank you!",
                reservation.getId(), reservation.getOffer().getTitle());

        createAndSend(client.getId(), message,
                NotificationType.RESERVATION_COLLECTED, reservation.getId());
    }

    @Override
    public void notifyClientDeliveryAssigned(Delivery delivery) {
        User client = delivery.getReservation().getUser();
        String livreurName = delivery.getLivreur().getFullName();
        Long reservationId = delivery.getReservation().getId();

        String message = String.format(
                "🚴 Your delivery for reservation #%d has been assigned to %s. Track it live!",
                reservationId, livreurName);

        createAndSend(client.getId(), message,
                NotificationType.DELIVERY_ASSIGNED, reservationId);
    }

    // ── LECTURE ──────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponseDTO> getMyNotifications(String userEmail) {
        User user = findUserOrThrow(userEmail);
        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponseDTO> getUnreadNotifications(String userEmail) {
        User user = findUserOrThrow(userEmail);
        return notificationRepository
                .findByUserIdAndIsReadFalseOrderByCreatedAtDesc(user.getId())
                .stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnread(String userEmail) {
        User user = findUserOrThrow(userEmail);
        return notificationRepository.countByUserIdAndIsReadFalse(user.getId());
    }


    // ── MARQUER COMME LU ─────────────────────────────────

    @Override
    public NotificationResponseDTO markAsRead(Long notificationId, String userEmail) {
        User user = findUserOrThrow(userEmail);
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Notification not found with id: " + notificationId));

        if (!notification.getUser().getId().equals(user.getId()))
            throw new UnauthorizedRoleException("You can only read your own notifications.");

        notification.setRead(true);
        return mapToDTO(notificationRepository.save(notification));
    }

    @Override
    public void markAllAsRead(String userEmail) {
        User user = findUserOrThrow(userEmail);
        notificationRepository.markAllAsReadByUserId(user.getId());
        log.info("All notifications marked as read for user #{}", user.getId());
    }

    @Override
    public void notifyVendorNewReservationById(Long reservationId) {

        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new RuntimeException("Reservation not found"));

        notifyVendorNewReservation(reservation);
    }

    // ── HELPERS ──────────────────────────────────────────

    private User findUserOrThrow(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + email));
    }

    private NotificationResponseDTO mapToDTO(Notification n) {
        return NotificationResponseDTO.builder()
                .id(n.getId())
                .userId(n.getUser().getId())
                .message(n.getMessage())
                .type(n.getType())
                .reservationId(n.getReservationId())
                .isRead(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}