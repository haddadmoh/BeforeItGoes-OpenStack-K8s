package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class ClassifyRequestDto {
    private String sujet;
    private String description;
}