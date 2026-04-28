package com.beforeitgoes.backend.Repositories.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription,Long>, JpaSpecificationExecutor<Subscription> {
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
    @Modifying
    @Query("UPDATE Subscription s SET s.status = 'EXPIRED' WHERE s.endDate < :now AND s.status != 'EXPIRED'")
    int markExpiredSubscriptions(@Param("now") LocalDateTime now);
    //historique 
    List<Subscription> findByUser_IdOrderByStartDateDesc(Long userId);

    @Query("SELECT COUNT(s) FROM Subscription s WHERE s.subscriptionPlan.idSubscriptionPlan = :planId")
    int countBySubscriptionPlanId(@Param("planId") Long planId);

    boolean existsBySubscriptionPlan_IdSubscriptionPlanAndStatus(Long idSubscriptionPlan, SubscriptionStatus status);
}

