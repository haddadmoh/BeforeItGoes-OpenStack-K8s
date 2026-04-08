package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

import com.beforeitgoes.backend.Entities.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "offers")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Offer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private Double  originalPrice;
    private Double  discountedPrice;
    private Integer quantityAvailable;
    private String  imageUrl;

    private LocalDateTime pickupStartTime;
    private LocalDateTime pickupEndTime;

    @Enumerated(EnumType.STRING)
    private Category category;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private OfferStatus status = OfferStatus.ACTIVE;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    // ✅ AJOUT — date d'archivage pour calculer les 7 jours
    private LocalDateTime archivedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id", nullable = false)
    private User vendor;

    @OneToMany(mappedBy = "offer", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OfferItem> items = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}