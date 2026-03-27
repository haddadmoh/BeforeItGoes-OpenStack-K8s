package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reclamation_messages")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReclamationMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reclamation_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Reclamation reclamation;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "sender_id", nullable = false)
    @JsonIgnoreProperties({"password", "failedLoginAttempts", "localAuthEnabled",
            "blockedAt", "lastLoginAt", "lastLogoutAt", "updatedAt",
            "hibernateLazyInitializer", "handler"})
    private User sender;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    private String senderRole; // CLIENT ou ADMIN

    private LocalDateTime sentAt;

    @PrePersist
    public void prePersist() {
        this.sentAt = LocalDateTime.now();
    }
}