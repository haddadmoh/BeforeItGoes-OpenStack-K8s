package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;

import java.util.List;

public interface ISubscriptionPlanServices {
    SubscriptionPlan ajouterSubscriptionPlan(SubscriptionPlan subscriptionPlan);
    List<SubscriptionPlan> afficherSubscriptionPlans();
    SubscriptionPlan afficherSubscriptionPlanSelonID(Long idSubscriptionPlan);
    SubscriptionPlan modifierSubscriptionPlan(SubscriptionPlan subscriptionPlan);
    SubscriptionPlan toggleSubscriptionPlanStatus(Long idSubscriptionPlan);
    void supprimerSubscriptionPlan(Long idSubscriptionPlan);
    List<com.beforeitgoes.backend.dto.SubscriptionPlan.SubscriptionPlanDto> afficherSubscriptionPlansAvecCount();

}
