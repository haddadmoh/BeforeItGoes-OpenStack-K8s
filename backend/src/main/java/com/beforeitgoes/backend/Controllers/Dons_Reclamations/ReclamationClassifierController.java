package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationClassifierService;
import com.beforeitgoes.backend.dto.dtoReclamations.ClassificationDto;
import com.beforeitgoes.backend.dto.dtoReclamations.ClassifyRequestDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationClassifierController {

    private final ReclamationClassifierService classifierService;

    @PostMapping("/classify")
    public ResponseEntity<ClassificationDto> classify(
            @RequestBody ClassifyRequestDto request) {
        return ResponseEntity.ok(classifierService.classify(request));
    }
}