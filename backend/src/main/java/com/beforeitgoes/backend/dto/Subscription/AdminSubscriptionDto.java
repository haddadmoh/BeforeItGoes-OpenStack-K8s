package com.beforeitgoes.backend.dto.Subscription;

import com.beforeitgoes.backend.Entities.Abonnement.Subscription;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AdminSubscriptionDto {
    private Long id;
    private Long userId;
    private String userFullName;
    private String userEmail;
    private String userRole;
    private Long planId;
    private String planName;
    private BigDecimal price;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String status;

    public AdminSubscriptionDto() {
    }

    public AdminSubscriptionDto(Subscription subscription) {
        this.id = subscription.getIdSubscription();
        this.startDate = subscription.getStartDate();
        this.endDate = subscription.getEndDate();
        this.status = subscription.getStatus() != null ? subscription.getStatus().name() : null;

        if (subscription.getUser() != null) {
            this.userId = subscription.getUser().getId();
            this.userFullName = subscription.getUser().getFullName();
            this.userEmail = subscription.getUser().getEmail();
            this.userRole = subscription.getUser().getRole() != null ? subscription.getUser().getRole().name() : null;
        }

        if (subscription.getSubscriptionPlan() != null) {
            this.planId = subscription.getSubscriptionPlan().getIdSubscriptionPlan();
            this.planName = subscription.getSubscriptionPlan().getName();
            this.price = subscription.getSubscriptionPlan().getPrice();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUserFullName() {
        return userFullName;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public String getUserRole() {
        return userRole;
    }

    public Long getPlanId() {
        return planId;
    }

    public String getPlanName() {
        return planName;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public LocalDateTime getStartDate() {
        return startDate;
    }

    public LocalDateTime getEndDate() {
        return endDate;
    }

    public String getStatus() {
        return status;
    }
}
