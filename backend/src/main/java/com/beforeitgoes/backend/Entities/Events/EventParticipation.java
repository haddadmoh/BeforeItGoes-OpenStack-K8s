package com.beforeitgoes.backend.Entities.Events;

import com.beforeitgoes.backend.Entities.User;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "event_participations",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"user_id", "event_id"})
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventParticipation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private ParticipationStatus status;

    private LocalDateTime registeredAt;

    private LocalDateTime cancelledAt;

    // ── QR Code fields ─────────────────────────────────────
    @Column(unique = true)
    private String qrToken;

    @Builder.Default
    private Boolean qrUsed = false;


    // ─── Relationships ─────────────────────────────────────

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Event event;

    // ─── Lifecycle hooks ───────────────────────────────────

    @PrePersist
    protected void onCreate() {
        this.registeredAt = LocalDateTime.now();
        this.status = ParticipationStatus.REGISTERED;
        this.qrToken = java.util.UUID.randomUUID().toString();
        this.qrUsed = false;
    }
}
