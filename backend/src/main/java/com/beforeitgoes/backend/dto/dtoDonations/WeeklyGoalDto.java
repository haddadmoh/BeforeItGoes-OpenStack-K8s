package com.beforeitgoes.backend.dto.dtoDonations;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WeeklyGoalDto {
    private Double goalKg;              // Objectif de la semaine
    private Double currentKg;           // Kg donnés cette semaine
    private Double remainingKg;         // Kg restants
    private Double progressPercent;     // Progression en %
    private Integer daysRemaining;      // Jours restants dans la semaine
    private Double previousWeekKg;      // Total semaine précédente
    private String motivationalMessage; // Message dynamique
    private Boolean goalReached;        // Objectif atteint ?
    private Boolean isManual;           // Objectif manuel ou auto ?
}