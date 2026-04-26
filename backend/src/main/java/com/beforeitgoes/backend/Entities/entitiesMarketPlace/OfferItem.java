package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "offer_items")
@Getter @Setter @Builder
@NoArgsConstructor @AllArgsConstructor
public class OfferItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private int quantity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offer_id", nullable = false)
    private Offer offer;
}
