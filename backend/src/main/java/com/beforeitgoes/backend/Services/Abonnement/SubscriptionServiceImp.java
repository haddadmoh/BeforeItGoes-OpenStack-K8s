package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.*;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Abonnement.NotificationRepository;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionPlanRepository;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.stripe.Stripe;
import com.stripe.model.checkout.Session;
import com.stripe.param.checkout.SessionCreateParams;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class SubscriptionServiceImp implements ISubscriptionServices {

    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    public SubscriptionServiceImp(
            SubscriptionRepository subscriptionRepository,
            SubscriptionPlanRepository subscriptionPlanRepository,
            UserRepository userRepository,
            NotificationRepository notificationRepository
    ) {
        this.subscriptionRepository = subscriptionRepository;
        this.subscriptionPlanRepository = subscriptionPlanRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
    }

    // -------------------------
    // 🔹 AJOUT STANDARD
    // -------------------------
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
        if (subscription.getStartDate() == null) subscription.setStartDate(LocalDateTime.now());
        if (subscription.getEndDate() == null)
            subscription.setEndDate(subscription.getStartDate().plusDays(plan.getDurationInDays()));
        if (subscription.getStatus() == null) subscription.setStatus(SubscriptionStatus.ACTIVE);

        return subscriptionRepository.save(subscription);
    }

    // -------------------------
    // 🔹 CRUD
    // -------------------------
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
    public List<Subscription> afficherSubscriptionsParUser(Long userId) {
        return subscriptionRepository.findByUser_Id(userId);
    }

    @Override
    public Subscription modifierSubscription(Subscription subscription) {
        Subscription existing = subscriptionRepository.findById(subscription.getIdSubscription())
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée"));

        if (subscription.getStartDate() != null) existing.setStartDate(subscription.getStartDate());
        if (subscription.getEndDate() != null) existing.setEndDate(subscription.getEndDate());
        if (subscription.getStatus() != null) existing.setStatus(subscription.getStatus());
        if (subscription.getSubscriptionPlan() != null) existing.setSubscriptionPlan(subscription.getSubscriptionPlan());

        existing.setUpdatedAt(LocalDateTime.now());
        return subscriptionRepository.save(existing);
    }

    @Override
    public void supprimerSubscription(Long idSubscription) {
        Subscription existing = subscriptionRepository.findById(idSubscription)
                .orElseThrow(() -> new RuntimeException("Subscription non trouvée"));
        subscriptionRepository.delete(existing);
    }
    @Override
    public List<Subscription> getUserSubscriptionHistory(Long userId) {
        return subscriptionRepository.findByUser_IdOrderByStartDateDesc(userId);
    }
    // -------------------------
    // 🔹 VALIDATION
    // -------------------------
    @Override
    public boolean canSubscribe(Long userId, Long planId) {
        List<Subscription> existing = subscriptionRepository
                .findByUserIdAndSubscriptionPlan_IdSubscriptionPlanAndStatus(userId, planId, SubscriptionStatus.ACTIVE);
        return existing.isEmpty();
    }

    // -------------------------
    // 🔹 SUPPRESSION DES NOTIFICATIONS D'UN ABONNEMENT
    // -------------------------
    @Transactional
    public void deleteNotificationsByUserAndSubscription(Long userId, Long subscriptionId) {
        List<Notification> notifs = notificationRepository.findByUserIdAndSubscriptionId(userId, subscriptionId);
        if (!notifs.isEmpty()) {
            notificationRepository.deleteAll(notifs);
            System.out.println("Notifications supprimées pour userId=" + userId + " et subscriptionId=" + subscriptionId);
        }
    }

    // -------------------------
    // 🔹 CREATE FROM CHECKOUT (après succès Stripe)
    // -------------------------
    @Transactional
    @Override
    public Subscription createSubscriptionAfterCheckout(User user, Long planId) {

        // 🔹 1. Récupérer abonnement actif AVANT modification
        Subscription oldSub = subscriptionRepository
                .findByUser_IdAndStatus(user.getId(), SubscriptionStatus.ACTIVE)
                .stream()
                .findFirst()
                .orElse(null);

        if (oldSub != null) {
            System.out.println("OLD SUB ID = " + oldSub.getIdSubscription());

            // 🔹 Supprimer toutes les notifications liées à l’ancien abonnement
            deleteNotificationsByUserAndSubscription(user.getId(), oldSub.getIdSubscription());

            // 🔹 Changer le statut de l'ancien abonnement
            oldSub.setStatus(SubscriptionStatus.EXPIRED);
            subscriptionRepository.save(oldSub);
        }

        // 🔹 2. Créer nouveau plan
        SubscriptionPlan plan = subscriptionPlanRepository.findById(planId)
                .orElseThrow(() -> new RuntimeException("Plan non trouvé"));

        Subscription newSub = new Subscription();
        newSub.setUser(user);
        newSub.setSubscriptionPlan(plan);
        newSub.setStartDate(LocalDateTime.now());
        newSub.setEndDate(LocalDateTime.now().plusDays(plan.getDurationInDays()));
        newSub.setStatus(SubscriptionStatus.ACTIVE);

        Subscription savedSub = subscriptionRepository.save(newSub);

        // 🔹 3. Notification de succès
        Notification newNotif = new Notification();
        newNotif.setUser(user);
        newNotif.setMessage("Votre abonnement a été renouvelé avec succès !");
        newNotif.setDateExpiration(savedSub.getEndDate());
        newNotif.setRead(false);
        newNotif.setSubscriptionId(savedSub.getIdSubscription());
        newNotif.setType(NotificationType.RENEWAL_SUCCESS);

        notificationRepository.save(newNotif);

        return savedSub;
    }

    // -------------------------
    // 🔹 CREATE STRIPE CHECKOUT SESSION
    // -------------------------
    @Override
    public String createCheckoutSession(User user, Long planId) {
        SubscriptionPlan plan = subscriptionPlanRepository.findById(planId)
                .orElseThrow(() -> new RuntimeException("Plan non trouvé"));

        Stripe.apiKey = stripeApiKey;

        try {
            long amountInCents = plan.getPrice()
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(0, RoundingMode.HALF_UP)
                    .longValue();

            SessionCreateParams params = SessionCreateParams.builder()
                    .setMode(SessionCreateParams.Mode.PAYMENT)
                    .setSuccessUrl("http://localhost:4200/success?planId=" + planId)
                    .setCancelUrl("http://localhost:4200/cancel")
                    .addLineItem(
                            SessionCreateParams.LineItem.builder()
                                    .setQuantity(1L)
                                    .setPriceData(
                                            SessionCreateParams.LineItem.PriceData.builder()
                                                    .setCurrency("usd")
                                                    .setUnitAmount(amountInCents)
                                                    .setProductData(
                                                            SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                                                    .setName(plan.getName())
                                                                    .build()
                                                    )
                                                    .build()
                                    )
                                    .build()
                    )
                    .build();

            Session session = Session.create(params);
            return session.getUrl();
        } catch (Exception e) {
            throw new RuntimeException("Erreur Stripe: " + e.getMessage());
        }
    }
}