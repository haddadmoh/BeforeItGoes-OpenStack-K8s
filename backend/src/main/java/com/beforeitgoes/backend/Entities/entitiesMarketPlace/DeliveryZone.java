package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "delivery_zones")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryZone {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private Double centerLat;

    @Column(nullable = false)
    private Double centerLng;

    /** Maximum delivery radius in kilometres */
    @Column(nullable = false)
    private Double radiusKm;

    @Builder.Default
    @Column(nullable = false)
    private Boolean active = true;

    /** Base delivery fee in TND */
    @Builder.Default
    @Column(nullable = false)
    private Double baseDeliveryFee = 2.0;

    /** Additional fee per kilometre in TND */
    @Builder.Default
    @Column(nullable = false)
    private Double perKmRate = 0.5;
}
