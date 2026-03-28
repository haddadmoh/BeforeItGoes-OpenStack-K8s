package com.beforeitgoes.backend.Repositories.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription,Long> {
    List<Subscription> findByUserIdAndSubscriptionPlan_IdSubscriptionPlanAndStatus(
            Long userId, Long idSubscriptionPlan, SubscriptionStatus status);
    // Pour récupérer l'abonnement actif d'un utilisateur
    List<Subscription> findByUser_IdAndStatus(Long userId, SubscriptionStatus status);
    List<Subscription> findByUser_Id(Long userId);
    // Récupérer les abonnements qui expirent bientôt (ex: dans 3 jours)
    @Query("SELECT s FROM Subscription s " +
            "JOIN FETCH s.user u " +
            "WHERE s.endDate BETWEEN :now AND :limitDate " +
            "AND s.status = :status")
    List<Subscription> findExpiringSoon(LocalDateTime now, LocalDateTime limitDate, SubscriptionStatus status);

    //historique 
    List<Subscription> findByUser_IdOrderByStartDateDesc(Long userId);
}

