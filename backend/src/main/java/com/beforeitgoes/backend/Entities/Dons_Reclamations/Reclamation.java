package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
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

    private LocalDateTime createdAt;

    // ✅ Relation avec User (CLIENT qui soumet la réclamation)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id", nullable = false)
    private User client;

    // ✅ Réponse de l'ADMIN (pas de relation, juste un champ texte)
    @Column(columnDefinition = "TEXT")
    private String adminResponse;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.status = ReclamationStatus.OUVERTE;
    }
}