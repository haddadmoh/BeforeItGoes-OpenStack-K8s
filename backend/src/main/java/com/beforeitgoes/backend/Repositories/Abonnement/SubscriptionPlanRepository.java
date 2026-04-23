package com.beforeitgoes.backend.Repositories.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan,Long> {
}
