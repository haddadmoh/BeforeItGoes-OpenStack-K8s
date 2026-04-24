package com.beforeitgoes.backend.dto.ai;

import lombok.Data;

@Data
public class AiWasteResponse {
    private String predictedType;
    private boolean recyclable;
    private double confidence;
    private String recommendedTreatment;
    private String recommendationReason;
}