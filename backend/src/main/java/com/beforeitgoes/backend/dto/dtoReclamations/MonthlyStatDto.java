package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class MonthlyStatDto {
    private Integer year;
    private Integer month;
    private Long count;
}