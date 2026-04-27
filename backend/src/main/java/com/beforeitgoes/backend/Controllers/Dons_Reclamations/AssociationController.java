package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Association;
import com.beforeitgoes.backend.Services.Dons_Reclamations.AssociationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/associations")
@RequiredArgsConstructor
public class AssociationController {

    private final AssociationService service;

    @GetMapping
    public ResponseEntity<List<Association>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/active")
    public ResponseEntity<List<Association>> getActive() {
        return ResponseEntity.ok(service.getActive());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Association> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Association association) {
        try {
            return ResponseEntity.ok(service.create(association));
        } catch (RuntimeException e) {
            if ("DUPLICATE_NAME".equals(e.getMessage())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "An association with this name already exists."));
            }
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Unable to create association."));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Association> update(
            @PathVariable Long id,
            @RequestBody Association association) {
        return ResponseEntity.ok(service.update(id, association));
    }

    @PutMapping("/{id}/toggle")
    public ResponseEntity<Void> toggleActive(@PathVariable Long id) {
        service.toggleActive(id);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}