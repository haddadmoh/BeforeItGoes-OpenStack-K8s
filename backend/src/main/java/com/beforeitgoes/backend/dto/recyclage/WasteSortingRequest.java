package com.beforeitgoes.backend.dto.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.MoistureLevel;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class WasteSortingRequest {
    private Double contaminationRate;
    private MoistureLevel moistureLevel;
    private String sortingNotes;
}