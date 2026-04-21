package com.beforeitgoes.backend.Services.ai.impl;

import com.beforeitgoes.backend.Services.ai.AiWasteService;
import com.beforeitgoes.backend.dto.ai.AiWasteResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class AiWasteServiceImpl implements AiWasteService {

    @Override
    public AiWasteResponse analyzeImage(MultipartFile file) {
        AiWasteResponse response = new AiWasteResponse();
        response.setPredictedType("NON_ORGANIC");
        response.setRecyclable(true);
        response.setConfidence(0.91);
        response.setRecommendedTreatment("SECONDARY_RECYCLING");
        response.setRecommendationReason("Matériau non organique détecté, adapté au recyclage secondaire.");

        AiWasteResponse.Prediction p1 = new AiWasteResponse.Prediction();
        p1.setLabel("plastic");
        p1.setScore(0.91);

        AiWasteResponse.Prediction p2 = new AiWasteResponse.Prediction();
        p2.setLabel("metal");
        p2.setScore(0.07);

        response.setTopPredictions(List.of(p1, p2));

        return response;
    }
}