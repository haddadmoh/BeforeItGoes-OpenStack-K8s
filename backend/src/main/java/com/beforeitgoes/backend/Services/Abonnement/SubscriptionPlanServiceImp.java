package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.OfferPlan;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionPlanRepository;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import com.beforeitgoes.backend.dto.SubscriptionPlan.OfferDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.beforeitgoes.backend.dto.SubscriptionPlan.SubscriptionPlanDto;

import java.util.Collections;
import java.util.Set;
import java.util.stream.Collectors;

import java.time.LocalDateTime;
import java.util.List;

@Service
@AllArgsConstructor
public class SubscriptionPlanServiceImp implements ISubscriptionPlanServices{
    @Autowired
    //injection par champ
    private SubscriptionPlanRepository subscriptionPlanRepository;
    @Autowired
    private SubscriptionRepository subscriptionRepository;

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

    // MÉTHODE (Best Seller)

    public List<SubscriptionPlanDto> afficherSubscriptionPlansAvecCount() {
        return subscriptionPlanRepository.findAll()
                .stream()
                .map(plan -> {
                    int count = subscriptionRepository.countBySubscriptionPlanId(plan.getIdSubscriptionPlan());
                    // Chercher l’offre active si elle existe
                    Set<OfferPlan> offers = plan.getOffers() != null ? plan.getOffers() : Collections.emptySet();
                    OfferPlan activeOffer = offers.stream()
                            .filter(offer -> offer.getStartDate().isBefore(LocalDateTime.now()) &&
                                    offer.getEndDate().isAfter(LocalDateTime.now()))
                            .findFirst()
                            .orElse(null);

                    com.beforeitgoes.backend.dto.SubscriptionPlan.OfferDto offerDto = null;
                    if (activeOffer != null) {
                        offerDto = new OfferDto(
                                activeOffer.getTitle(),
                                activeOffer.getDiscountPercentage(),
                                activeOffer.getStartDate(),
                                activeOffer.getEndDate(),
                                new SubscriptionPlanDto(
                                        plan.getIdSubscriptionPlan(),
                                        plan.getName(),
                                        plan.getDescription(),
                                        plan.getPrice(),
                                        plan.getDurationInDays(),
                                        plan.getStatus(),
                                        count,
                                        null // Pas d’offre imbriquée ici
                                        )
                        );
                    }
                    return new SubscriptionPlanDto(
                            plan.getIdSubscriptionPlan(),
                            plan.getName(),
                            plan.getDescription(),
                            plan.getPrice(), // ✅ PLUS D’ERREUR
                            plan.getDurationInDays(),
                            plan.getStatus(),
                            count,
                            offerDto
                    );
                }).collect(Collectors.toList());
    }
}
