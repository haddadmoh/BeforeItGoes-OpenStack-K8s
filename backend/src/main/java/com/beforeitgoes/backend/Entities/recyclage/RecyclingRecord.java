package com.beforeitgoes.backend.Entities.recyclage;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "recycling_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecyclingRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "waste_lot_id", nullable = false, unique = true)
    private WasteLot wasteLot;

    @Column(nullable = false)
    private Double inputQuantity;

    private Double outputQuantity;

    @Column(length = 100)
    private String processType;

    private LocalDateTime processedAt;

    @PrePersist
    public void onCreate() {
        if (this.processedAt == null) {
            this.processedAt = LocalDateTime.now();
        }
    }
}