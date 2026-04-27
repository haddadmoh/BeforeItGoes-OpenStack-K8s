package com.beforeitgoes.backend.dto.dtoDonations;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ImpactDto {
    // ── Core stats ──
    private Double totalKg;            // Total kg sauvés (all time)
    private Double monthKg;            // Kg sauvés ce mois

    // ── Impact environnemental ──
    private Double totalMeals;         // Repas équivalents
    private Double totalCo2Kg;         // CO2 évité en kg
    private Double totalWaterLiters;   // Eau économisée en L
    private Double equivalentCarKm;    // Km voiture évités

    // ── Engagement ──
    private Integer totalDonations;    // Nombre total de donations livrées
    private Integer totalAssociationsHelped; // Nombre d'associations différentes

    // ── Badge motivationnel ──
    private String impactLevel;        // "Starter" / "Regular" / "Champion" / "Hero"
    private String motivationalMessage;
}