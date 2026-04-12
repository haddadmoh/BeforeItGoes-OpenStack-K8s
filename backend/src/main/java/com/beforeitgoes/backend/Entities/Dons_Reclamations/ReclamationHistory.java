package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reclamation_history")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReclamationHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reclamation_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Reclamation reclamation;

    @Enumerated(EnumType.STRING)
    private ReclamationStatus oldStatus;

    @Enumerated(EnumType.STRING)
    private ReclamationStatus newStatus;

    private String changedBy; // email

    private LocalDateTime changedAt;

    @Column(length = 2000)
    private String note;

    @PrePersist
    public void prePersist() {
        this.changedAt = LocalDateTime.now();
    }
}