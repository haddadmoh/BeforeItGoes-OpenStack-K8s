package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ClassificationDto {
    private String type;       // PANIER_NON_CONFORME, COMMERCE_ABSENT, FRAUDE, AUTRE
    private String priority;   // BASSE, MOYENNE, HAUTE
    private int confidence;    // 0-100
    private String reason;     // explication courte
}