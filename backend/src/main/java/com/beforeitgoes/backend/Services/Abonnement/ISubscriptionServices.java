package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.User;

import java.util.List;

public interface ISubscriptionServices {

    // 🔹 CRUD standard
    Subscription ajouterSubscription(Subscription subscription);
    List<Subscription> afficherSubscriptions();
    Subscription afficherSubscriptionSelonID(Long idSubscription);
    Subscription modifierSubscription(Subscription subscription);
    void supprimerSubscription(Long idSubscription);

    // 🔹 Vérifie si l'utilisateur peut souscrire au plan
    boolean canSubscribe(Long userId, Long planId);

    // 🔹 Crée l'abonnement après succès Stripe Checkout
    Subscription createSubscriptionAfterCheckout(User user, Long planId);

    // 🔹 Crée la session Stripe Checkout et renvoie l'URL
    String createCheckoutSession(User user, Long planId);
    List<Subscription> afficherSubscriptionsParUser(Long userId);

    List<Subscription> getUserSubscriptionHistory(Long userId);
}