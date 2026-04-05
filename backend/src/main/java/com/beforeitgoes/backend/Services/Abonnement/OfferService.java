package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.OfferPlan;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Abonnement.OfferPlanRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OfferService {

    private final OfferPlanRepository offerPlanRepository;
    private final UserRepository userRepository;
    private final OfferEmailService offerEmailService;

    /**
     * Création d'une offre + envoi des emails à tous les utilisateurs
     */
    public OfferPlan createOffer(OfferPlan offerPlan) {

        // Sauvegarder l'offre dans la base
        OfferPlan savedOffer = offerPlanRepository.save(offerPlan);

        //  Récupérer tous les utilisateurs
        List<User> users = userRepository.findAll();

        // Envoyer les emails en arrière-plan
        sendOfferEmailsAsync(savedOffer, users);

        return savedOffer;
    }
    // ✅ Récupérer toutes les offres
    public List<OfferPlan> getAllOffers() {
        return offerPlanRepository.findAll();
    }

    // ✅ Récupérer une offre par id
    public OfferPlan getOfferById(Long id) {
        return offerPlanRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Offre non trouvée avec id " + id));
    }

    // ✅ Supprimer une offre
    @Transactional
    public void deleteOffer(Long id) {
        OfferPlan offer = offerPlanRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Offre non trouvée"));

        if (offer.getSubscriptionPlan() != null) {
            offer.getSubscriptionPlan().getOffers().remove(offer); // 🔥 IMPORTANT
            offer.setSubscriptionPlan(null);
        }

        offerPlanRepository.delete(offer);
    }

    /**
     * Envoi asynchrone des emails pour éviter de bloquer la requête HTTP
     */
    @Async
    public void sendOfferEmailsAsync(OfferPlan offer, List<User> users) {
        String subject = "Nouvelle offre : " + offer.getTitle();
        String content = "Bonjour,\n\n" +
                "Nous avons une nouvelle offre sur : " + offer.getSubscriptionPlan().getName() + "\n" +
                "Titre : " + offer.getTitle() + "\n" +
                "Description : " + offer.getDescription() + "\n" +
                "Réduction : " + offer.getDiscountPercentage() + "%\n" +
                "Valable jusqu'au : " + offer.getEndDate() + "\n\n" +
                "Profitez-en vite !";

        for (User user : users) {
            try {
                offerEmailService.sendOfferEmail(user.getEmail(), subject, content);
            } catch (Exception e) {
                System.err.println("Erreur en envoyant l'email à : " + user.getEmail());
                e.printStackTrace();
            }
        }
    }
}