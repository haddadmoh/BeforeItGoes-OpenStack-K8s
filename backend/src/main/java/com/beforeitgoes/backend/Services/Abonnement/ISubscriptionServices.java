package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;

import java.util.List;

public interface ISubscriptionServices {
    Subscription ajouterSubscription(Subscription subscription);
    List<Subscription> afficherSubscriptions();
    Subscription afficherSubscriptionSelonID(Long idSubscription);
    Subscription modifierSubscription(Subscription subscription);
    void supprimerSubscription(Long idSubscription);
    boolean canSubscribe(Long userId, Long planId);
}

