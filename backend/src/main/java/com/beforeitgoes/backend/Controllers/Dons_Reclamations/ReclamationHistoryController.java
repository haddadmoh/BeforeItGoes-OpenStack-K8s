package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationHistoryService;
import com.beforeitgoes.backend.dto.dtoDonations.ReclamationHistoryDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationHistoryController {

    private final ReclamationHistoryService historyService;

    @GetMapping("/{id}/history")
    public ResponseEntity<List<ReclamationHistoryDto>> getHistory(@PathVariable Long id) {
        return ResponseEntity.ok(historyService.getHistory(id));
    }
}