package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationPredictionService;
import com.beforeitgoes.backend.dto.dtoReclamations.PredictionDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationPredictionController {

    private final ReclamationPredictionService predictionService;

    @GetMapping("/predict")
    public ResponseEntity<PredictionDto> predict(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String priority) {
        return ResponseEntity.ok(predictionService.predict(type, priority));
    }
}