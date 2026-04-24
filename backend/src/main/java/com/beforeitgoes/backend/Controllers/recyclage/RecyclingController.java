package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.RecyclingRecord;
import com.beforeitgoes.backend.Services.recyclage.RecyclingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/recycling")
@RequiredArgsConstructor
public class RecyclingController {

    private final RecyclingService recyclingService;

    @PostMapping("/process")
    public RecyclingRecord processWaste(@RequestParam Long wasteLotId,
                                        @RequestParam Double outputQuantity,
                                        @RequestParam String processType) {
        return recyclingService.processWaste(wasteLotId, outputQuantity, processType);
    }

    @GetMapping("/waste-lot/{wasteLotId}")
    public RecyclingRecord getByWasteLotId(@PathVariable Long wasteLotId) {
        return recyclingService.getByWasteLotId(wasteLotId);
    }
}