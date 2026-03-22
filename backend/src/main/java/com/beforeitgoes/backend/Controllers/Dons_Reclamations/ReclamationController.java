package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationController {

    private final ReclamationService service;

    @PostMapping
    public ResponseEntity<Reclamation> create(
            @RequestBody Reclamation reclamation,
            @RequestParam Long clientId) {
        return ResponseEntity.ok(service.create(reclamation, clientId));
    }
    @GetMapping
    public ResponseEntity<List<Reclamation>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Reclamation> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Reclamation> update(@PathVariable Long id,
                                              @RequestBody Reclamation reclamation) {
        return ResponseEntity.ok(service.update(id, reclamation));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}