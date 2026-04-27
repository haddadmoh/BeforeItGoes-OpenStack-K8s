package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "vendor_weekly_goals")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VendorWeeklyGoal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Objectif hebdomadaire en kilogrammes.
     * Auto-calculé au départ (moyenne 4 dernières semaines + 10%),
     * modifiable par le vendor dans son profil.
     */
    @Column(nullable = false)
    private Double goalKg;

    /**
     * Indique si le vendor a manuellement défini son objectif.
     * Si false → le système peut le recalculer automatiquement chaque semaine.
     */
    @Column(name = "is_manual", nullable = false)
    @Builder.Default
    private Boolean isManual = false;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vendor_id", nullable = false, unique = true)
    @JsonIgnoreProperties({"password", "failedLoginAttempts", "localAuthEnabled",
            "blockedAt", "lastLoginAt", "lastLogoutAt", "updatedAt",
            "hibernateLazyInitializer", "handler"})
    private User vendor;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        if (this.isManual == null) {
            this.isManual = false;
        }
    }
}