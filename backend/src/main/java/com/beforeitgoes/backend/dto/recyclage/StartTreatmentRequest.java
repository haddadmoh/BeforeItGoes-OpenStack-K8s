package com.beforeitgoes.backend.dto.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.TreatmentType;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StartTreatmentRequest {
    private TreatmentType treatmentType;
    private String processingNotes;
}