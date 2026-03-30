package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reclamations")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Reclamation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String sujet;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    private ReclamationType type;

    @Enumerated(EnumType.STRING)
    private ReclamationStatus status;

    // ✅ Nouveau
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReclamationPriority priority = ReclamationPriority.MOYENNE;

    @Column(nullable = false)
    private boolean anonymous = false;

    private LocalDateTime createdAt;

    @Column(columnDefinition = "TEXT")
    private String adminResponse;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "client_id", nullable = false)
    @JsonIgnoreProperties({"password", "failedLoginAttempts", "localAuthEnabled",
            "blockedAt", "lastLoginAt", "lastLogoutAt", "updatedAt",
            "hibernateLazyInitializer", "handler"})
    private User client;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "offer_id", nullable = false)
    @JsonIgnoreProperties({"vendor", "hibernateLazyInitializer", "handler"})
    private Offer offer;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.status = ReclamationStatus.OUVERTE;
        if (this.priority == null) {
            this.priority = ReclamationPriority.MOYENNE;
        }
    }
}