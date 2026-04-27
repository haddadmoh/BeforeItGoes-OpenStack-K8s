package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.VendorWeeklyGoalService;
import com.beforeitgoes.backend.dto.dtoDonations.WeeklyGoalDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/vendor-goals")
@RequiredArgsConstructor
public class VendorWeeklyGoalController {

    private final VendorWeeklyGoalService goalService;

    /**
     * ✅ Récupère le widget hebdomadaire complet pour un vendor.
     */
    @GetMapping("/{vendorId}/widget")
    public ResponseEntity<WeeklyGoalDto> getWidget(@PathVariable Long vendorId) {
        return ResponseEntity.ok(goalService.getWeeklyGoalWidget(vendorId));
    }

    /**
     * ✅ Le vendor modifie manuellement son objectif.
     */
    @PutMapping("/{vendorId}/goal")
    public ResponseEntity<WeeklyGoalDto> updateGoal(
            @PathVariable Long vendorId,
            @RequestBody Map<String, Double> body) {
        Double newGoalKg = body.get("goalKg");
        return ResponseEntity.ok(goalService.updateGoal(vendorId, newGoalKg));
    }

    /**
     * ✅ Reset à l'objectif auto-calculé.
     */
    @PostMapping("/{vendorId}/reset")
    public ResponseEntity<WeeklyGoalDto> resetToAuto(@PathVariable Long vendorId) {
        return ResponseEntity.ok(goalService.resetToAuto(vendorId));
    }
}