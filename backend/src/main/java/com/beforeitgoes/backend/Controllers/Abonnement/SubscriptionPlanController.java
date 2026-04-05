package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Services.Abonnement.ISubscriptionPlanServices;
import com.beforeitgoes.backend.dto.SubscriptionPlan.SubscriptionPlanDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/subscriptionPlans") // URL RESTful
public class SubscriptionPlanController {
    @Autowired
    private ISubscriptionPlanServices subscriptionPlanServices;
    // Plus besoin de @Autowired avec @AllArgsConstructor

    // Créer un plan
    @PostMapping
    SubscriptionPlan addSubscriptionPlan(@RequestBody SubscriptionPlan subscriptionPlan){
        return subscriptionPlanServices.ajouterSubscriptionPlan(subscriptionPlan);
    }

    // Lister tous les plans
    @GetMapping
    List<SubscriptionPlan> getSubscriptionPlans(){
        return subscriptionPlanServices.afficherSubscriptionPlans();
    }

    //  Récupérer un plan par ID
    @GetMapping("/{idP}")
    SubscriptionPlan getSubscriptionPlanById(@PathVariable("idP") long idSubscriptionPlan){
        return subscriptionPlanServices.afficherSubscriptionPlanSelonID(idSubscriptionPlan);
    }

    // Mettre à jour un plan
    @PutMapping("/{idP}")
    SubscriptionPlan updatePlan(@PathVariable Long idP, @RequestBody SubscriptionPlan subscriptionPlan){
        subscriptionPlan.setIdSubscriptionPlan(idP); // passer l’ID du path
        return subscriptionPlanServices.modifierSubscriptionPlan(subscriptionPlan);
    }

    // Supprimer / Désactiver un plan
    @DeleteMapping("/{idP}")
    void deleteSubscriptionPlan(@PathVariable("idP") long idSubscriptionPlan){
        subscriptionPlanServices.supprimerSubscriptionPlan(idSubscriptionPlan);
    }
    @GetMapping("/withCount")
    public List<SubscriptionPlanDto> getSubscriptionPlansAvecCount() {
        return subscriptionPlanServices.afficherSubscriptionPlansAvecCount();
    }

}