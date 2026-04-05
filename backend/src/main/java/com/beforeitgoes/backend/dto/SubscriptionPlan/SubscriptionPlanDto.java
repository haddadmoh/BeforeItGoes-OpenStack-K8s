package com.beforeitgoes.backend.dto.SubscriptionPlan;

import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionPlanStatus;
import com.beforeitgoes.backend.dto.SubscriptionPlan.OfferDto; // nouveau DTO pour les offres

import java.math.BigDecimal;

public class SubscriptionPlanDto {

    private Long idSubscriptionPlan;
    private String name;
    private String description;
    private BigDecimal price; //  FIX
    private Integer durationInDays;
    private SubscriptionPlanStatus status; // FIX
    private int subscribersCount;

    private OfferDto activeOffer; // ✅ nouvelle propriété pour l’offre active

    // Ancien constructeur (inchangé)
    public SubscriptionPlanDto(Long idSubscriptionPlan, String name, String description,
                               BigDecimal price, Integer durationInDays,
                               SubscriptionPlanStatus status, int subscribersCount) {
        this.idSubscriptionPlan = idSubscriptionPlan;
        this.name = name;
        this.description = description;
        this.price = price;
        this.durationInDays = durationInDays;
        this.status = status;
        this.subscribersCount = subscribersCount;
    }

    // Nouveau constructeur incluant l’offre active
    public SubscriptionPlanDto(Long idSubscriptionPlan, String name, String description,
                               BigDecimal price, Integer durationInDays,
                               SubscriptionPlanStatus status, int subscribersCount,
                               OfferDto activeOffer) {
        this.idSubscriptionPlan = idSubscriptionPlan;
        this.name = name;
        this.description = description;
        this.price = price;
        this.durationInDays = durationInDays;
        this.status = status;
        this.subscribersCount = subscribersCount;
        this.activeOffer = activeOffer;
    }

    // Getters & Setters existants
    public Long getIdSubscriptionPlan() { return idSubscriptionPlan; }
    public void setIdSubscriptionPlan(Long idSubscriptionPlan) { this.idSubscriptionPlan = idSubscriptionPlan; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public Integer getDurationInDays() { return durationInDays; }
    public void setDurationInDays(Integer durationInDays) { this.durationInDays = durationInDays; }

    public SubscriptionPlanStatus getStatus() { return status; }
    public void setStatus(SubscriptionPlanStatus status) { this.status = status; }

    public int getSubscribersCount() { return subscribersCount; }
    public void setSubscribersCount(int subscribersCount) { this.subscribersCount = subscribersCount; }

    // 🔹 Getters et Setters pour l’offre active
    public OfferDto getActiveOffer() { return activeOffer; }
    public void setActiveOffer(OfferDto activeOffer) { this.activeOffer = activeOffer; }
}