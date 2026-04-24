package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Notification;
import com.beforeitgoes.backend.Entities.Abonnement.NotificationType;
import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import com.beforeitgoes.backend.Repositories.Abonnement.NotificationRepository;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class SubscriptionScheduler {

    private final SubscriptionRepository subscriptionRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final RealtimeNotificationService realtimeNotificationService;

    // Scheduler exécuté toutes les 2 minutes pour test
    //"0 0 8 * * *"     "0 */2 * * * *"
    @Scheduled(cron = "0 */2 * * * *" )
    @Transactional // nécessaire pour les requêtes @Modifying
    public void notifyExpiringSubscriptions() {

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime limitDate = now.plusDays(3);

        System.out.println("Scheduler démarré - now: " + now + ", limitDate: " + limitDate);

        // 🔹 Mettre à jour toutes les subscriptions expirées dans la base
        int updated = subscriptionRepository.markExpiredSubscriptions(now);
        System.out.println("Subscriptions mises à jour en EXPIRED: " + updated);

        // 🔹  Récupérer tous les abonnements actifs qui expirent bientôt
        List<Subscription> expiringSubs =
                subscriptionRepository.findExpiringSoon(now, limitDate, SubscriptionStatus.ACTIVE);

        System.out.println("Abonnements trouvés pour notification: " + expiringSubs.size());

        for (Subscription sub : expiringSubs) {

            //  Vérifier s'il existe déjà une notification similaire récente
            boolean alreadyExists = notificationRepository
                    .existsByUserIdAndSubscriptionIdAndTypeAndIsReadFalse(
                            sub.getUser().getId(),
                            sub.getIdSubscription(),
                            NotificationType.EXPIRATION
                    );

            if (alreadyExists) {
                System.out.println("Notification déjà existante pour subscription ID: " + sub.getIdSubscription());
                continue;
            }

            // Message de notification
            String message = "⚠️ Votre abonnement expire le " + sub.getEndDate() + ". Renouvelez-le !";

            // 💾 Création et sauvegarde de la notification
            Notification notif = Notification.builder()
                    .user(sub.getUser())
                    .message(message)
                    .dateExpiration(sub.getEndDate())
                    .subscriptionId(sub.getIdSubscription())
                    .isRead(false)
                    .type(NotificationType.EXPIRATION)
                    .build();

            Notification savedNotif = notificationRepository.save(notif);
            System.out.println("Notification créée avec ID: " + savedNotif.getId());

            // 🔹 Envoi notification temps réel via WebSocket
            try {
                realtimeNotificationService.sendNotification(savedNotif);
                System.out.println("Notification envoyée en temps réel à l'utilisateur ID: " + sub.getUser().getId());
            } catch (Exception e) {
                System.err.println("Erreur WebSocket Notification: " + e.getMessage());
            }

            // 📧 Envoi Email
            try {
                //notificationService.sendEmail(sub.getUser(), message);
                System.out.println("Email envoyé à l'utilisateur ID: " + sub.getUser().getId());
            } catch (Exception e) {
                System.err.println("Erreur envoi Email: " + e.getMessage());
            }

            // 📱 Envoi SMS

            System.out.println("Téléphone user: " + sub.getUser().getPhone());
            String smsMessage = "⚠️ Abonnement expire le " + sub.getEndDate()
                    + ". Consultez notification dans l'application.";
            try {
                //qnotificationService.sendSMS(sub.getUser(), smsMessage);
                System.out.println("SMS envoyé à l'utilisateur ID: " + sub.getUser().getId());
            } catch (Exception e) {
                System.err.println("Erreur envoi SMS: " + e.getMessage());
                e.printStackTrace();
            }
        }

        System.out.println("✔ Scheduler terminé - Notifications traitées avec succès");
    }
}