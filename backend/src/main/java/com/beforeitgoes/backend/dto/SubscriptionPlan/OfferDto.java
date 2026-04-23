package com.beforeitgoes.backend.dto.SubscriptionPlan;

import java.time.LocalDateTime;

public class OfferDto {

    private String title;
    private Double discountPercentage;
    private LocalDateTime startDate;
    private LocalDateTime endDate;

    private SubscriptionPlanDto subscriptionPlan;

    public OfferDto(String title, Double discountPercentage, LocalDateTime startDate, LocalDateTime endDate, SubscriptionPlanDto subscriptionPlan) {
        this.title = title;
        this.discountPercentage = discountPercentage;
        this.startDate = startDate;
        this.endDate = endDate;
        this.subscriptionPlan = subscriptionPlan;

    }

    // Getters et setters
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public Double getDiscountPercentage() { return discountPercentage; }
    public void setDiscountPercentage(Double discountPercentage) { this.discountPercentage = discountPercentage; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public SubscriptionPlanDto getSubscriptionPlan() { return subscriptionPlan; }
    public void setSubscriptionPlan(SubscriptionPlanDto subscriptionPlan) { this.subscriptionPlan = subscriptionPlan; }
}