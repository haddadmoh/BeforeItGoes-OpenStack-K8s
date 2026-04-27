package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class PredictionDto {
    private int minDays;
    private int maxDays;
    private int confidence;   // 0-100
    private int basedOn;      // nombre de réclamations analysées
    private String label;     // "2-3 days", "Less than 1 day"...
}