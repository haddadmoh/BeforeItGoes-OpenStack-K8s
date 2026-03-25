package com.beforeitgoes.backend.Repositories.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription,Long> {
    List<Subscription> findByUserIdAndSubscriptionPlan_IdSubscriptionPlanAndStatus(
            Long userId, Long idSubscriptionPlan, SubscriptionStatus status);

    List<Subscription> findByUser_Id(Long userId);
}

