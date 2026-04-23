package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Notification;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RealtimeNotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    public void sendNotification(Notification notification) {
        // Chaque utilisateur a son topic unique : /topic/notifications/{userId}
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + notification.getUser().getId(),
                notification
        );
    }
}