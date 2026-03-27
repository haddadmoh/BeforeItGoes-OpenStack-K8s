package com.beforeitgoes.backend.Repositories.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Notification;
import com.beforeitgoes.backend.Entities.Abonnement.NotificationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Récupérer toutes les notifications d’un utilisateur
    List<Notification> findByUserId(Long userId);
    // Vérifier si une notification non lue existe pour un abonnement spécifique
    boolean existsByUserIdAndSubscriptionIdAndTypeAndIsReadFalse(Long userId, Long subscriptionId, NotificationType type);

    // 🔹 Supprimer toutes les notifications liées à un abonnement
    @Transactional
    @Modifying
    @Query("DELETE FROM Notification n WHERE n.user.id = :userId AND n.subscriptionId = :subscriptionId")
    void deleteAllByUserIdAndSubscriptionId(Long userId, Long subscriptionId);
    // 🔹 Ajouter méthode pour récupérer notifications par utilisateur + abonnement
    List<Notification> findByUserIdAndSubscriptionId(Long userId, Long subscriptionId);
}