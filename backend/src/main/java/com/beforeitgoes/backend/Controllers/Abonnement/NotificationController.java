package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Notification;
import com.beforeitgoes.backend.Repositories.Abonnement.NotificationRepository;
import com.beforeitgoes.backend.dto.Notif.NotificationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    // 🔹 Convertir Notification en NotificationDTO
    private NotificationDTO toDTO(Notification notif) {
        return NotificationDTO.builder()
                .id(notif.getId())
                .message(notif.getMessage())
                .dateExpiration(notif.getDateExpiration())
                .isRead(notif.isRead())
                .subscriptionId(notif.getSubscriptionId())
                .type(notif.getType())
                .userId(notif.getUser() != null ? notif.getUser().getId() : null) // 🔹 important
                .build();
    }

    // Récupérer toutes les notifications d’un utilisateur
    @GetMapping("/users/{userId}")
    public List<NotificationDTO> getUserNotifications(@PathVariable Long userId) {
        List<Notification> notifications = notificationRepository.findByUserId(userId);
        return notifications.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    // Récupérer uniquement les notifications non lues
    @GetMapping("/users/{userId}/unread")
    public List<NotificationDTO> getUnreadUserNotifications(@PathVariable Long userId) {
        List<Notification> notifications = notificationRepository.findByUserIdAndIsReadFalse(userId);
        return notifications.stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    // Marquer comme lue
    @PutMapping("/{id}/read")
    public void markAsRead(@PathVariable Long id) {
        Notification notif = notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification non trouvée"));
        notif.setRead(true);
        notificationRepository.save(notif);
    }

    // Créer une notification et la diffuser en temps réel
    @PostMapping("/send")
    public NotificationDTO sendNotification(@RequestBody Notification notif) {
        Notification saved = notificationRepository.save(notif);
        // Envoyer au client via WebSocket
        messagingTemplate.convertAndSend("/topic/notifications", toDTO(saved));
        return toDTO(saved);
    }
}