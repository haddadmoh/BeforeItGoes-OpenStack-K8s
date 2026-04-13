package com.beforeitgoes.backend.dto.recyclage;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CompleteTreatmentRequest {
    private Double processedQuantity;
    private Double actualOutputQuantity;
    private String processingNotes;
}