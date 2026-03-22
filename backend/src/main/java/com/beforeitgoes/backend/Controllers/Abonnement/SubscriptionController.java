package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Services.Abonnement.ISubscriptionServices;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/subscriptions") // URL RESTful
public class SubscriptionController {
    @Autowired
    private ISubscriptionServices subscriptionServices;

    // User statique avec ID 1
    private static final User STATIC_USER = new User();

    // Bloc d'initialisation statique
    static {
        STATIC_USER.setId(1L);
        // Vous pouvez ajouter d'autres propriétés si nécessaire
        // STATIC_USER.setFullName("Utilisateur par défaut");
        // STATIC_USER.setEmail("user@example.com");
    }

    //  Créer un abonnement
    @PostMapping
    Subscription addSubscription(@RequestBody Subscription subscription){
        // Assigner automatiquement le user statique
        subscription.setUser(STATIC_USER);
        return subscriptionServices.ajouterSubscription(subscription);
    }

    // Lister tous les abonnements
    @GetMapping
    List<Subscription> getSubscriptions(){
        return subscriptionServices.afficherSubscriptions();
    }

    //  Récupérer un abonnement par ID
    @GetMapping("/{id}")
    Subscription getSubscriptionById(@PathVariable("id") long idSubscription){
        return subscriptionServices.afficherSubscriptionSelonID(idSubscription);
    }

    //  Mettre à jour un abonnement
    @PutMapping("/{id}")
    Subscription updateSubscription(@PathVariable Long id,@RequestBody Subscription subscription){
        // Optionnel : forcer aussi le user statique dans la mise à jour
        subscription.setUser(STATIC_USER);
        subscription.setIdSubscription(id);
        return subscriptionServices.modifierSubscription(subscription);
    }

    //  Supprimer / Annuler un abonnement
    @DeleteMapping("/{id}")
    void deleteSubscription(@PathVariable("id") long idSubscription){
        subscriptionServices.supprimerSubscription(idSubscription);
    }
}