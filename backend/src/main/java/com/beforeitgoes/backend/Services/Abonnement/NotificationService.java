package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Notification;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Abonnement.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    // 📧 Email (simulation)
    public void sendEmail(User user, String message) {
        System.out.println("📧 Email envoyé à : " + user.getEmail());
        System.out.println("Message : " + message);
    }

    // 📱 SMS (simulation)
    public void sendSMS(User user, String message) {
        System.out.println("📱 SMS envoyé à : " + user.getPhone());
        System.out.println("Message : " + message);
    }

    // 🔹 Marquer toutes les notifications liées à un abonnement comme lues
    public void markNotificationsAsRead(User user, Long subscriptionId) {
        List<Notification> notifications = notificationRepository
                .findByUserIdAndSubscriptionId(user.getId(), subscriptionId);
        for (Notification notif : notifications) {
            notif.setRead(true);
        }
        notificationRepository.saveAll(notifications);
    }
}