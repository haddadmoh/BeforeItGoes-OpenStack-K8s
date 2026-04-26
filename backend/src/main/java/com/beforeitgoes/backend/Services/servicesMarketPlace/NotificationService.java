package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Delivery;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.NotificationType;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Reservation;
import com.beforeitgoes.backend.dto.dtoMarketPlace.NotificationResponseDTO;

import java.util.List;

public interface NotificationService {

    // ── Créer + envoyer en temps réel ────────────────────
    void createAndSend(Long recipientUserId, String message,
                       NotificationType type, Long reservationId);

    // ── Méthodes métier appelées depuis ReservationService ─

    /** CLIENT vient de réserver → notif au VENDOR */
    void notifyVendorNewReservation(Reservation reservation);

    void notifyVendorNewReservationById(Long reservationId);

    /** VENDOR confirme → notif au CLIENT */
    void notifyClientReservationConfirmed(Reservation reservation);

    /** VENDOR ou CLIENT annule → notif au CLIENT */
    void notifyClientReservationCancelled(Reservation reservation);

    /** VENDOR marque collecté → notif au CLIENT */
    void notifyClientReservationCollected(Reservation reservation);

    /** Livreur assigné → notif au CLIENT */
    void notifyClientDeliveryAssigned(Delivery delivery);

    // ── Lecture ──────────────────────────────────────────
    List<NotificationResponseDTO> getMyNotifications(String userEmail);
    List<NotificationResponseDTO> getUnreadNotifications(String userEmail);
    long countUnread(String userEmail);

    // ── Marquer comme lu ─────────────────────────────────
    NotificationResponseDTO markAsRead(Long notificationId, String userEmail);
    void markAllAsRead(String userEmail);
}