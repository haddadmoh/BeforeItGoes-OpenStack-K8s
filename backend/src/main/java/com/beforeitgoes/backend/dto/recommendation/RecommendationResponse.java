package com.beforeitgoes.backend.dto.recommendation;

public class RecommendationResponse {

    private String recommended_plan;

    public RecommendationResponse() {
    }

    public RecommendationResponse(String recommended_plan) {
        this.recommended_plan = recommended_plan;
    }

    public String getRecommended_plan() {
        return recommended_plan;
    }

    public void setRecommended_plan(String recommended_plan) {
        this.recommended_plan = recommended_plan;
    }
}