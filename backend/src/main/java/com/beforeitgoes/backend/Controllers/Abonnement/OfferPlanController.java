package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.Abonnement.OfferPlan;
import com.beforeitgoes.backend.Services.Abonnement.OfferService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/offers")
@RequiredArgsConstructor
public class OfferPlanController {

    private final OfferService offerService;

    @PostMapping
    public OfferPlan createOffer(@RequestBody OfferPlan offer) {
        return offerService.createOffer(offer);
    }
    // Récupérer toutes les offres
    @GetMapping
    public List<OfferPlan> getAllOffers() {
        return offerService.getAllOffers();
    }

    // Récupérer une offre par id
    @GetMapping("/{id}")
    public OfferPlan getOfferById(@PathVariable Long id) {
        return offerService.getOfferById(id);
    }

    // Supprimer une offre
    @DeleteMapping("/{id}")
    public void deleteOffer(@PathVariable Long id) {
        offerService.deleteOffer(id);
    }
}