package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Services.Abonnement.ISubscriptionServices;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/subscriptions")
public class SubscriptionController {

    @Autowired
    private ISubscriptionServices subscriptionServices;

    // 🔹 CRUD standard

    @PostMapping
    public Subscription addSubscription(@RequestBody Subscription subscription){
        if(subscription.getUser() == null) {
            throw new IllegalArgumentException("L'utilisateur doit être défini !");
        }
        return subscriptionServices.ajouterSubscription(subscription);
    }

    @GetMapping
    public List<Subscription> getSubscriptions(){
        return subscriptionServices.afficherSubscriptions();
    }

    @GetMapping("/{id}")
    public Subscription getSubscriptionById(@PathVariable("id") long idSubscription){
        return subscriptionServices.afficherSubscriptionSelonID(idSubscription);
    }

    @PutMapping("/{id}")
    public Subscription updateSubscription(@PathVariable Long id, @RequestBody Subscription subscription){
        if(subscription.getUser() == null) {
            throw new IllegalArgumentException("L'utilisateur doit être défini !");
        }
        subscription.setIdSubscription(id);
        return subscriptionServices.modifierSubscription(subscription);
    }

    @DeleteMapping("/{id}")
    public void deleteSubscription(@PathVariable("id") long idSubscription){
        subscriptionServices.supprimerSubscription(idSubscription);
    }

    // 🔹 Validation pour Angular via POST avec JWT
    @PostMapping("/validate")
    public ValidationResponse validateSubscription(@RequestBody ValidationRequest request) {
        boolean canSubscribe = subscriptionServices.canSubscribe(request.getUserId(), request.getPlanId());
        if (canSubscribe) {
            return new ValidationResponse(true, "Abonnement valide");
        } else {
            return new ValidationResponse(false, "Vous avez déjà un abonnement actif !");
        }
    }

    // 🔹 Classe pour récupérer le body du POST
    public static class ValidationRequest {
        private Long userId;
        private Long planId;

        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }

        public Long getPlanId() { return planId; }
        public void setPlanId(Long planId) { this.planId = planId; }
    }

    // 🔹 Réponse de validation
    public static class ValidationResponse {
        private boolean valid;
        private String message;

        public ValidationResponse(boolean valid, String message) {
            this.valid = valid;
            this.message = message;
        }

        public boolean isValid() { return valid; }
        public String getMessage() { return message; }
    }
}