package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class TopAssociationDto {
    private String name;
    private String domain;
    private Long count;
}