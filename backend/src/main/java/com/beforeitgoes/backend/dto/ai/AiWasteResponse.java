package com.beforeitgoes.backend.dto.ai;

import lombok.Data;
import java.util.List;

@Data
public class AiWasteResponse {

    private String predictedType;
    private boolean recyclable;
    private double confidence;
    private String recommendedTreatment;
    private String recommendationReason;
    private List<Prediction> topPredictions;

    @Data
    public static class Prediction {
        private String label;
        private double score;
    }
}