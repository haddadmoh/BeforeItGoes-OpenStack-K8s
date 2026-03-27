package com.beforeitgoes.backend.dto.dtoDonations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReclamationHistoryDto {
    private Long id;
    private ReclamationStatus oldStatus;
    private ReclamationStatus newStatus;
    private String changedBy;
    private LocalDateTime changedAt;
    private String note;
}