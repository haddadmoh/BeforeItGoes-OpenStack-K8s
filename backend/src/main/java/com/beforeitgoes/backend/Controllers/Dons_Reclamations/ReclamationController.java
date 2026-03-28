package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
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
            @RequestParam Long clientId,
            @RequestParam Long offerId) {  // 👈 ajout offerId
        return ResponseEntity.ok(service.create(reclamation, clientId, offerId));
    }

    @GetMapping
    public ResponseEntity<org.springframework.data.domain.Page<Reclamation>> getAll(
            @RequestParam(required = false) Long clientId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status, // ✅ ajout
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "desc") String sort) {
        var direction = "asc".equalsIgnoreCase(sort)
                ? org.springframework.data.domain.Sort.Direction.ASC
                : org.springframework.data.domain.Sort.Direction.DESC;
        var pageable = org.springframework.data.domain.PageRequest.of(
                page, size, org.springframework.data.domain.Sort.by(direction, "createdAt"));
        return ResponseEntity.ok(service.search(clientId, search, status, pageable)); // ✅
    }

    @GetMapping("/client/{clientId}")
    public ResponseEntity<org.springframework.data.domain.Page<Reclamation>> getByClient(
            @PathVariable Long clientId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "desc") String sort) {
        var direction = "asc".equalsIgnoreCase(sort)
                ? org.springframework.data.domain.Sort.Direction.ASC
                : org.springframework.data.domain.Sort.Direction.DESC;
        var pageable = org.springframework.data.domain.PageRequest.of(page, size, org.springframework.data.domain.Sort.by(direction, "createdAt"));
        return ResponseEntity.ok(service.getAllByClientId(clientId, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Reclamation> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Reclamation> update(
            @PathVariable Long id,
            @RequestBody Reclamation reclamation) {
        return ResponseEntity.ok(service.update(id, reclamation));
    }

    @PutMapping("/{id}/traiter")
    public ResponseEntity<Reclamation> traiter(
            @PathVariable Long id,
            @RequestParam ReclamationStatus status,
            @RequestParam String adminResponse) {
        return ResponseEntity.ok(service.traiter(id, adminResponse, status));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}