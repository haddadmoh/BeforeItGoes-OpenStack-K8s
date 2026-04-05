package com.beforeitgoes.backend.Entities.Abonnement;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Set;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@FieldDefaults(level = AccessLevel.PRIVATE)

public class SubscriptionPlan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    long idSubscriptionPlan;
    @Column(nullable = false, length = 100)
    String name;
    @Column(columnDefinition = "TEXT")
    String description;
    @Column(nullable = false)
    BigDecimal price;
    @Column(name = "duration_in_days", nullable = false)
    Integer  durationInDays;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    SubscriptionPlanStatus status;

    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @Column(name = "updated_at")
    LocalDateTime updatedAt;

    @OneToMany(mappedBy = "subscriptionPlan",
            cascade = CascadeType.ALL)
    @JsonIgnore
    Set<Subscription> subscriptions ;


    @OneToMany(mappedBy = "subscriptionPlan",
            cascade = CascadeType.ALL,
            fetch = FetchType.EAGER)
    @JsonIgnore
    private Set<OfferPlan> offers; // <-- nouvelle propriété

    public Set<OfferPlan> getOffers() {
        return offers;
    }

    public void setOffers(Set<OfferPlan> offers) {
        this.offers = offers;
    }

    // ===== Audit automatique =====
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }


    public long getIdSubscriptionPlan() {
        return idSubscriptionPlan;
    }

    public void setIdSubscriptionPlan(long idSubscriptionPlan) {
        this.idSubscriptionPlan = idSubscriptionPlan;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Set<Subscription> getSubscriptions() {
        return subscriptions;
    }

    public void setSubscriptions(Set<Subscription> subscriptions) {
        this.subscriptions = subscriptions;
    }

    public Integer getDurationInDays() {
        return durationInDays;
    }

    public void setDurationInDays(Integer durationInDays) {
        this.durationInDays = durationInDays;
    }

    public SubscriptionPlanStatus getStatus() {
        return status;
    }

    public void setStatus(SubscriptionPlanStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
    public long getPriceInCents() {
        if (price == null) return 0;
        return price.multiply(new BigDecimal(100)).longValue();
    }
}

