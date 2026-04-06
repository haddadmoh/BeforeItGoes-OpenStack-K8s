package com.beforeitgoes.backend.Services.Dons_Reclamations.Notifications;

import com.beforeitgoes.backend.dto.dtoDonations.NotificationDto;

public interface NotificationService {
    void sendToUser(String userEmail, NotificationDto notification);
    void notifyReclamationStatus(String clientEmail, Long reclamationId, String newStatus);
    void notifyReclamationResponse(String clientEmail, Long reclamationId, String adminResponse);
    void sendToAdmins(NotificationDto notification);
    void notifyEscalade(Long reclamationId, String sujet, String clientName); // ✅

}