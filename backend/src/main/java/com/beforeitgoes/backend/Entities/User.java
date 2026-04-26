package com.beforeitgoes.backend.Entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column
    private String password;

    @Column(nullable = false)
    @Builder.Default
    private Boolean localAuthEnabled = true;

    @Column(unique = true)
    private String phone;

    @Column
    private String address;

    @Column
    private String city;

    @Column
    private String postalCode;

    // ── Champs vendor (from A) ────────────────────────────────────────────────

    @Column(length = 255)
    private String openingHours;

    @Column
    private LocalTime openingTime;

    @Column
    private LocalTime closingTime;

    @Column(length = 1500)
    private String description;

    @Column(length = 500)
    private String photoUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "badge")
    private VendorBadge badge;

    @Column(name = "success_rate")
    @Builder.Default
    private Double successRate = 0.0;

    // ── Champs livreur GPS (from B) ──────────────────────────────────────────

    /** Coordonnées GPS — utilisées pour l'attribution automatique des livreurs */
    @Column
    private Double latitude;

    @Column
    private Double longitude;

    /**
     * Note du livreur (1.0 – 5.0, défaut 5.0).
     * score = distance*0.6 + nbLivraisonsActives*0.3 - rating*0.1
     */
    @Column(nullable = false)
    @Builder.Default
    private Double rating = 5.0;

    // ── Statut & sécurité ────────────────────────────────────────────────────

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(nullable = false)
    @Builder.Default
    private Integer failedLoginAttempts = 0;

    // ── Timestamps ───────────────────────────────────────────────────────────

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column
    private LocalDateTime updatedAt;

    @Column
    private LocalDateTime blockedAt;

    @Column
    private LocalDateTime lastLoginAt;

    @Column
    private LocalDateTime lastLogoutAt;

    // ── Lifecycle ────────────────────────────────────────────────────────────

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.status == null) {
            this.status = Status.ACTIVE;
        }
        if (this.failedLoginAttempts == null) {
            this.failedLoginAttempts = 0;
        }
        if (this.localAuthEnabled == null) {
            this.localAuthEnabled = true;
        }
        if (this.successRate == null) {
            this.successRate = 0.0;
        }
        if (this.rating == null) {
            this.rating = 5.0;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    public boolean hasUsableLocalPassword() {
        return password != null && !password.isBlank() && !Boolean.FALSE.equals(localAuthEnabled);
    }

    public boolean isAdminLocalOnly() {
        return role == Role.ADMIN;
    }
}
