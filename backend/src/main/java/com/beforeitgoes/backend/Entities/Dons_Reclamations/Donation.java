package com.beforeitgoes.backend.Entities.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "donations")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer quantity;
    private String associationName;

    @Enumerated(EnumType.STRING)
    private DonationStatus status;

    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id", nullable = false)
    private User vendor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offer_id", nullable = false)
    private Offer offer;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.status = DonationStatus.EN_ATTENTE;
    }
}