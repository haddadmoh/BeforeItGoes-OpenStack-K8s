package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlan;
import com.beforeitgoes.backend.Services.Abonnement.ISubscriptionPlanServices;
import com.beforeitgoes.backend.dto.SubscriptionPlan.SubscriptionPlanDto;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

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

    @PatchMapping("/{idP}/toggle-status")
    SubscriptionPlan togglePlanStatus(@PathVariable Long idP) {
        return subscriptionPlanServices.toggleSubscriptionPlanStatus(idP);
    }

    // Supprimer / Désactiver un plan
    @DeleteMapping("/{idP}")
    public ResponseEntity<?> deleteSubscriptionPlan(@PathVariable("idP") long idSubscriptionPlan) {
        try {
            subscriptionPlanServices.supprimerSubscriptionPlan(idSubscriptionPlan);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            Map<String, String> response = new HashMap<>();
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
        }
    }
    @GetMapping("/withCount")
    public List<SubscriptionPlanDto> getSubscriptionPlansAvecCount() {
        return subscriptionPlanServices.afficherSubscriptionPlansAvecCount();
    }

}
