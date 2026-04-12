package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "donations")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Integer quantity;

    /**
     * Unité de mesure de la quantité.
     * Indispensable pour le calcul d'impact (CO2, repas équivalents).
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private DonationUnit unit = DonationUnit.KG;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DonationStatus status;

    /**
     * Date prévue pour la collecte par l'association.
     * Renseigné par le vendor à la création.
     */
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @Column(name = "pickup_date")
    private LocalDateTime pickupDate;

    /**
     * Notes libres du vendor (ex: "Conserver au frais", "Pain de la veille").
     */
    @Column(length = 1000)
    private String notes;

    /**
     * Raison d'annulation (obligatoire si status = ANNULEE).
     */
    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * Date effective de livraison.
     * Set automatiquement quand status passe à LIVREE.
     * Utilisé pour les stats d'impact réel.
     */
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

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

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "association_id")
    private Association association;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = DonationStatus.EN_ATTENTE;
        }
        if (this.unit == null) {
            this.unit = DonationUnit.KG;
        }
    }

    /**
     * Hook appelé avant chaque update pour synchroniser deliveredAt.
     * Si le status passe à LIVREE et deliveredAt n'est pas encore set → on le set.
     */
    @PreUpdate
    public void preUpdate() {
        if (this.status == DonationStatus.LIVREE && this.deliveredAt == null) {
            this.deliveredAt = LocalDateTime.now();
        }
    }
}