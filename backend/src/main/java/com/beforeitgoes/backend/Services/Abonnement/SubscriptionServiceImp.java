package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionPlanRepository;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@AllArgsConstructor
public class SubscriptionServiceImp implements ISubscriptionServices {

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private SubscriptionPlanRepository subscriptionPlanRepository;

    @Override
    public Subscription ajouterSubscription(Subscription subscription) {
        if (subscription.getSubscriptionPlan() == null
                || subscription.getSubscriptionPlan().getIdSubscriptionPlan() == 0) {
            throw new RuntimeException("Le plan d'abonnement doit être renseigné");
        }

        SubscriptionPlan plan = subscriptionPlanRepository
                .findById(subscription.getSubscriptionPlan().getIdSubscriptionPlan())
                .orElseThrow(() -> new RuntimeException("Le plan d'abonnement n'existe pas"));

        subscription.setSubscriptionPlan(plan);

        // Optionnel : calcul automatique de endDate si startDate et endDate non renseignés
        if (subscription.getStartDate() == null) {
            subscription.setStartDate(LocalDateTime.now());
        }
        if (subscription.getEndDate() == null) {
            subscription.setEndDate(subscription.getStartDate().plusDays(plan.getDurationInDays()));
        }

        return subscriptionRepository.save(subscription);
    }

    @Override
    public List<Subscription> afficherSubscriptions() {
        return subscriptionRepository.findAll();
    }

    @Override
    public Subscription afficherSubscriptionSelonID(Long idSubscription) {
        return subscriptionRepository.findById(idSubscription)
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée avec l'ID: " + idSubscription));
    }

    @Override
    public Subscription modifierSubscription(Subscription subscription) {
        Subscription existingSubscription = subscriptionRepository
                .findById(subscription.getIdSubscription())
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée avec l'ID: " + subscription.getIdSubscription()));

        if (subscription.getStartDate() != null) {
            existingSubscription.setStartDate(subscription.getStartDate());
        }
        if (subscription.getEndDate() != null) {
            existingSubscription.setEndDate(subscription.getEndDate());
        }
        if (subscription.getStatus() != null) {
            existingSubscription.setStatus(subscription.getStatus());
        }
        if (subscription.getSubscriptionPlan() != null) {
            existingSubscription.setSubscriptionPlan(subscription.getSubscriptionPlan());
        }

        existingSubscription.setUpdatedAt(LocalDateTime.now());

        return subscriptionRepository.save(existingSubscription);
    }

    @Override
    public void supprimerSubscription(Long idSubscription) {
        Subscription existingSubscription = subscriptionRepository
                .findById(idSubscription)
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée avec l'ID: " + idSubscription));

        subscriptionRepository.delete(existingSubscription);
    }

    @Override
    public boolean canSubscribe(Long userId, Long planId) {
        List<Subscription> existing = subscriptionRepository
                .findByUserIdAndSubscriptionPlan_IdSubscriptionPlanAndStatus(userId, planId, SubscriptionStatus.ACTIVE);
        return existing.isEmpty();
    }
}