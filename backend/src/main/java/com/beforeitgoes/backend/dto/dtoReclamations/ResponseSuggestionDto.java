package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ResponseSuggestionDto {
    private String suggestion;
    private String tone;        // "professional", "empathetic", "firm"
    private double confidence;
}