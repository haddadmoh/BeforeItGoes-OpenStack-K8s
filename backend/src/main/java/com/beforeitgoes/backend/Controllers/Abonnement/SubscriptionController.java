package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.Abonnement.ISubscriptionServices;
import com.beforeitgoes.backend.Services.Abonnement.NotificationService;
import lombok.AllArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@AllArgsConstructor
@RequestMapping("/subscriptions")
public class SubscriptionController {

    private final ISubscriptionServices subscriptionServices;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // 🔹 CRUD standard
    @PostMapping
    public Subscription addSubscription(@RequestBody Subscription subscription) {
        return subscriptionServices.ajouterSubscription(subscription);
    }

    @GetMapping
    public List<Subscription> getSubscriptions() {
        return subscriptionServices.afficherSubscriptions();
    }

    @GetMapping("/{id:\\d+}")
    public Subscription getSubscriptionById(@PathVariable("id") long idSubscription) {
        return subscriptionServices.afficherSubscriptionSelonID(idSubscription);
    }

    @PutMapping("/{id}")
    public Subscription updateSubscription(@PathVariable Long id, @RequestBody Subscription subscription) {
        subscription.setIdSubscription(id);
        return subscriptionServices.modifierSubscription(subscription);
    }

    @DeleteMapping("/{id}")
    public void deleteSubscription(@PathVariable("id") long idSubscription) {
        subscriptionServices.supprimerSubscription(idSubscription);
    }

    // 🔹 Validation d’abonnement pour un utilisateur connecté (JWT)
    @PostMapping("/validate")
    public ValidationResponse validateSubscription(@RequestBody ValidationRequest request) {
        User currentUser = getCurrentUser();
        boolean canSubscribe = subscriptionServices.canSubscribe(currentUser.getId(), request.getPlanId());
        return canSubscribe
                ? new ValidationResponse(true, "Abonnement valide")
                : new ValidationResponse(false, "Vous avez déjà un abonnement actif !");
    }
    // 🔹 HISTORIQUE DE L'UTILISATEUR CONNECTÉ
    @GetMapping("/my-history")
    public List<Subscription> getMySubscriptionHistory() {
        User currentUser = getCurrentUser();
        return subscriptionServices.getUserSubscriptionHistory(currentUser.getId());
    }
    // 🔹 Stripe Checkout : création de la session
    @PostMapping("/confirm-checkout")
    public Map<String, String> confirmCheckout(@RequestBody CheckoutRequest request) {
        User currentUser = getCurrentUser();
        String checkoutUrl = subscriptionServices.createCheckoutSession(currentUser, request.getPlanId());
        return Map.of("url", checkoutUrl);
    }

    // 🔹 Création d’un abonnement après paiement réussi Stripe
    @PostMapping("/create-after-checkout")
    public Subscription createAfterCheckout(@RequestBody CheckoutCompleteRequest request) {
        User currentUser = getCurrentUser();

        // 🔹 Récupérer tous les abonnements actifs de l'utilisateur
        List<Subscription> activeSubs = subscriptionServices.afficherSubscriptionsParUser(currentUser.getId());
        for (Subscription sub : activeSubs) {
            if (sub.getStatus() == SubscriptionStatus.ACTIVE) {
                // ⚠ Désactiver l'ancien abonnement
                sub.setStatus(SubscriptionStatus.EXPIRED);
                subscriptionServices.modifierSubscription(sub);

                // ⚠ Marquer ses notifications comme lues
                notificationService.markNotificationsAsRead(currentUser, sub.getIdSubscription());
            }
        }

        // 🔹 Créer le nouvel abonnement
        return subscriptionServices.createSubscriptionAfterCheckout(currentUser, request.getPlanId());
    }

    @GetMapping("/user/{userId}")
    public List<Subscription> getSubscriptionsByUser(@PathVariable Long userId) {
        User currentUser = getCurrentUser();
        if (!currentUser.getId().equals(userId) && currentUser.getRole() != Role.ADMIN) {
            throw new RuntimeException("Accès interdit");
        }
        return subscriptionServices.afficherSubscriptionsParUser(userId);
    }

    // 🔹 Helper pour récupérer l’utilisateur connecté via JWT
    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
    }

    // 🔹 Classes request/response
    public static class ValidationRequest {
        private Long planId;
        public Long getPlanId() { return planId; }
        public void setPlanId(Long planId) { this.planId = planId; }
    }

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

    public static class CheckoutRequest {
        private Long planId;
        public Long getPlanId() { return planId; }
        public void setPlanId(Long planId) { this.planId = planId; }
    }

    public static class CheckoutCompleteRequest {
        private Long planId;
        public Long getPlanId() { return planId; }
        public void setPlanId(Long planId) { this.planId = planId; }
    }
}