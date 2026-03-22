package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionPlanRepository;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@AllArgsConstructor
public class SubscriptionPlanServiceImp implements ISubscriptionPlanServices{
    @Autowired
    //injection par champ
    private SubscriptionPlanRepository subscriptionPlanRepository;

    @Override
    public SubscriptionPlan ajouterSubscriptionPlan(SubscriptionPlan subscriptionPlan) {
        return subscriptionPlanRepository.save(subscriptionPlan);
    }

    @Override
    public List<SubscriptionPlan> afficherSubscriptionPlans() {
        return subscriptionPlanRepository.findAll();
    }

    @Override
    public SubscriptionPlan afficherSubscriptionPlanSelonID(Long idSubscriptionPlan) {
        return subscriptionPlanRepository.findById(idSubscriptionPlan).get();
    }

    @Override
    public SubscriptionPlan modifierSubscriptionPlan(SubscriptionPlan subscriptionPlan) {
        SubscriptionPlan existingPlan = subscriptionPlanRepository
                .findById(subscriptionPlan.getIdSubscriptionPlan())
                .orElseThrow(() -> new RuntimeException("Plan not found"));

        // Mise à jour partielle avec vérification null
        if (subscriptionPlan.getName() != null) {
            existingPlan.setName(subscriptionPlan.getName());
        }

        if (subscriptionPlan.getPrice() != null) {
            existingPlan.setPrice(subscriptionPlan.getPrice());
        }

        // ✅ Vérification IMPORTANTE pour Integer
        if (subscriptionPlan.getDurationInDays() != null) {
            existingPlan.setDurationInDays(subscriptionPlan.getDurationInDays());
        }

        if (subscriptionPlan.getStatus() != null) {
            existingPlan.setStatus(subscriptionPlan.getStatus());
        }

        if (subscriptionPlan.getDescription() != null) {
            existingPlan.setDescription(subscriptionPlan.getDescription());
        }

        existingPlan.setUpdatedAt(LocalDateTime.now());

        return subscriptionPlanRepository.save(existingPlan);
    }

    @Override
    public void supprimerSubscriptionPlan(Long idSubscriptionPlan) {
        subscriptionPlanRepository.deleteById(idSubscriptionPlan);
    }
}
