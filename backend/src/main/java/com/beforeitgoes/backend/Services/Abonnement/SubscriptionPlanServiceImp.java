package com.beforeitgoes.backend.Services.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.OfferPlan;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlanStatus;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionPlanRepository;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import com.beforeitgoes.backend.dto.SubscriptionPlan.OfferDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.beforeitgoes.backend.dto.SubscriptionPlan.SubscriptionPlanDto;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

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
    public SubscriptionPlan toggleSubscriptionPlanStatus(Long idSubscriptionPlan) {
        SubscriptionPlan existingPlan = subscriptionPlanRepository
                .findById(idSubscriptionPlan)
                .orElseThrow(() -> new RuntimeException("Plan not found"));

        existingPlan.setStatus(
                existingPlan.getStatus() == SubscriptionPlanStatus.ACTIVE
                        ? SubscriptionPlanStatus.INACTIVE
                        : SubscriptionPlanStatus.ACTIVE
        );
        existingPlan.setUpdatedAt(LocalDateTime.now());

        return subscriptionPlanRepository.save(existingPlan);
    }

    @Override
    public void supprimerSubscriptionPlan(Long idSubscriptionPlan) {
        SubscriptionPlan plan = subscriptionPlanRepository.findById(idSubscriptionPlan)
                .orElseThrow(() -> new RuntimeException("Plan introuvable."));

        int subscriptionCount = subscriptionRepository.countBySubscriptionPlanId(idSubscriptionPlan);

        if (subscriptionCount > 0) {
            throw new RuntimeException("Impossible de supprimer ce plan : des abonnements sont déjà associés à ce plan. Désactivez le plan à la place.");
        }

        subscriptionPlanRepository.delete(plan);
    }

    // MÉTHODE (Best Seller)

    public List<SubscriptionPlanDto> afficherSubscriptionPlansAvecCount() {
        return subscriptionPlanRepository.findAll()
                .stream()
                .map(plan -> {
                    int count = subscriptionRepository.countBySubscriptionPlanId(plan.getIdSubscriptionPlan());
                    // Chercher l’offre active si elle existe
                    Set<OfferPlan> offers = plan.getOffers() != null ? plan.getOffers() : Collections.emptySet();
                    offers.forEach(o -> System.out.println("Plan " + plan.getName() + " -> Offre: " + o.getTitle()));

                    LocalDateTime now = LocalDateTime.now();
                    OfferPlan activeOffer = offers.stream()
                            .filter(offer -> offer.getStartDate() != null && offer.getEndDate() != null)
                            .filter(offer -> !now.isBefore(offer.getStartDate()) &&
                                    !now.isAfter(offer.getEndDate()))
                            .findFirst() // ⚠️ on garde ton comportement (pas max pour ne rien casser)
                            .orElse(null);

                    OfferDto offerDto = null;

                    if (activeOffer != null) {
                        offerDto = new OfferDto(
                                activeOffer.getTitle(),
                                activeOffer.getDiscountPercentage(),
                                activeOffer.getStartDate(),
                                activeOffer.getEndDate(),
                               null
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
