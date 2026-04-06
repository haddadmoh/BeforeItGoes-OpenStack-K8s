package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "donations")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer quantity;
    //private String associationName;

    @Enumerated(EnumType.STRING)
    private DonationStatus status;

    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id", nullable = false)
    @JsonIgnoreProperties({"password", "failedLoginAttempts", "localAuthEnabled",
            "blockedAt", "lastLoginAt", "lastLogoutAt", "updatedAt",
            "hibernateLazyInitializer", "handler"})
    private User vendor;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "offer_id", nullable = false)
    @JsonIgnoreProperties({"vendor", "hibernateLazyInitializer", "handler"})
    private Offer offer;

    //association
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "association_id")
    private Association association;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.status = DonationStatus.EN_ATTENTE;
    }
}