package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class TopVendorDto {
    private String fullName;
    private String email;
    private Long count;
}