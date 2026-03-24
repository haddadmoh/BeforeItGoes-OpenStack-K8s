package com.beforeitgoes.backend.Entities.recyclage;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "compost_deliveries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompostDelivery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // farmer statique
    private String farmerName;

    private String farmerPhone;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "waste_lot_id", nullable = false)
    private WasteLot wasteLot;

    @Column(nullable = false)
    private Double quantityDelivered;

    private LocalDateTime deliveredAt;

    @PrePersist
    public void onCreate() {
        if (this.deliveredAt == null) {
            this.deliveredAt = LocalDateTime.now();
        }
    }
}