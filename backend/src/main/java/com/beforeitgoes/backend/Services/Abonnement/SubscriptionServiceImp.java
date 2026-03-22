package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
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
    private SubscriptionRepository subscriptionRepository; // final et pas @Autowired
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
        // 1. Récupérer l'existant
        Subscription existingSubscription = subscriptionRepository
                .findById(subscription.getIdSubscription())
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée avec l'ID: " + subscription.getIdSubscription()));

        // 2. Mise à jour partielle - seulement les champs non-nuls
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



        // 3. Mettre à jour la date de modification
        existingSubscription.setUpdatedAt(LocalDateTime.now());

        // 4. Sauvegarder et retourner
        return subscriptionRepository.save(existingSubscription);
    }

    @Override
    public void supprimerSubscription(Long idSubscription) {
        // Vérifier que la subscription existe avant de supprimer
        Subscription existingSubscription = subscriptionRepository
                .findById(idSubscription)
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée avec l'ID: " + idSubscription));

        subscriptionRepository.delete(existingSubscription);
    }
}