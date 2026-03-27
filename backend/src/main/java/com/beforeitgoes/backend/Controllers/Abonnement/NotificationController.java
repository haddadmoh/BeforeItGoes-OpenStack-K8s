package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Notification;
import com.beforeitgoes.backend.Repositories.Abonnement.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository notificationRepository;

    // Récupérer toutes les notifications d’un utilisateur
    @GetMapping("/users/{userId}")
    public List<Notification> getUserNotifications(@PathVariable Long userId) {
        return notificationRepository.findByUserId(userId);
    }

    // Marquer une notification comme lue
    @PutMapping("/{id}/read")
    public void markAsRead(@PathVariable Long id) {
        Notification notif = notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification non trouvée"));
        notif.setRead(true);
        notificationRepository.save(notif);
    }
}