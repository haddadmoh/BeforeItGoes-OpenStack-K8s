package com.beforeitgoes.backend.Services.Dons_Reclamations.Notifications;

import com.beforeitgoes.backend.dto.dtoDonations.NotificationDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;

@Slf4j
@Service("donsReclamationsNotificationService") // 👈 nom unique
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    @Override
    public void sendToUser(String userEmail, NotificationDto notification) {
        log.info("📨 Sending notification to: {}", userEmail);
        messagingTemplate.convertAndSendToUser(
                userEmail,
                "/queue/notifications",
                notification
        );
    }

    @Override
    public void notifyReclamationStatus(
            String clientEmail,
            Long reclamationId,
            String newStatus) {
        NotificationDto notification = NotificationDto.builder()
                .type("RECLAMATION_STATUS")
                .message("Your reclamation #" + reclamationId +
                        " status has been updated to: " + newStatus)
                .reclamationId(reclamationId)
                .status(newStatus)
                .timestamp(LocalDateTime.now())
                .build();
        sendToUser(clientEmail, notification);
    }

    @Override
    public void notifyReclamationResponse(
            String clientEmail,
            Long reclamationId,
            String adminResponse) {
        NotificationDto notification = NotificationDto.builder()
                .type("RECLAMATION_RESPONSE")
                .message("Admin responded to your reclamation #" + reclamationId)
                .reclamationId(reclamationId)
                .status(adminResponse)
                .timestamp(LocalDateTime.now())
                .build();
        sendToUser(clientEmail, notification);
    }
    @Override
    public void sendToAdmins(NotificationDto notification) {
        messagingTemplate.convertAndSend("/topic/admin-notifications", notification);
    }
}