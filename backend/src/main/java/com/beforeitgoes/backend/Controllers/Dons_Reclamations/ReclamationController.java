package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationService;
import com.beforeitgoes.backend.dto.dtoReclamations.ResponseSuggestionDto;
import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationResponseAIService;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationType;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationPriority;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationController {

    private final ReclamationService service;
    private final ReclamationResponseAIService responseAIService;

    @PostMapping
    public ResponseEntity<?> create(
            @RequestBody Reclamation reclamation,
            @RequestParam Long clientId,
            @RequestParam Long offerId) {
        try {
            return ResponseEntity.ok(service.create(reclamation, clientId, offerId));
        } catch (RuntimeException e) {
            String msg = e.getMessage();
            if (msg != null && msg.startsWith("SPAM_LIMIT")) {
                return ResponseEntity.badRequest()
                        .body(java.util.Map.of("message",
                                "You have reached the maximum of 3 reclamations per day. Please try again tomorrow."));
            }
            if (msg != null && msg.startsWith("MODERATION:")) {
                String word = msg.replace("MODERATION:", "");
                return ResponseEntity.badRequest()
                        .body(java.util.Map.of("message",
                                "Your message contains an inappropriate word: \"" + word + "\". Please rephrase."));
            }
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("message", "Unable to submit reclamation."));
        }
    }

    @GetMapping
    public ResponseEntity<org.springframework.data.domain.Page<Reclamation>> getAll(
            @RequestParam(required = false) Long clientId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "desc") String sort) {

        var direction = "asc".equalsIgnoreCase(sort)
                ? org.springframework.data.domain.Sort.Direction.ASC
                : org.springframework.data.domain.Sort.Direction.DESC;
        var pageable = org.springframework.data.domain.PageRequest.of(
                page, size,
                org.springframework.data.domain.Sort.by(direction, "createdAt"));

        // ✅ Si clientId présent → filtre par client (CLIENT)
        // ✅ Si clientId absent → retourne tout (ADMIN)
        return ResponseEntity.ok(service.search(clientId, search, status, pageable));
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
    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<org.springframework.data.domain.Page<Reclamation>> getByVendorOffers(
            @PathVariable Long vendorId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size) {
        var pageable = org.springframework.data.domain.PageRequest.of(
                page, size,
                org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "createdAt"
                )
        );
        return ResponseEntity.ok(service.getByVendorOffers(vendorId, pageable));
    }

    // ✅ NEW : génération de réponse admin via IA
    @PostMapping("/{id}/suggest-response")
    public ResponseEntity<ResponseSuggestionDto> suggestResponse(@PathVariable Long id) {
        return ResponseEntity.ok(responseAIService.suggestResponse(id));
    }

    // ✅ NEW : recherche avancée pour un vendor (réclamations sur ses offres)
    @GetMapping("/vendor/{vendorId}/search")
    public ResponseEntity<Page<Reclamation>> searchByVendor(
            @PathVariable Long vendorId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ReclamationStatus status,
            @RequestParam(required = false) ReclamationType type,
            @RequestParam(required = false) ReclamationPriority priority,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        var direction = "asc".equalsIgnoreCase(sortDir)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        var pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        return ResponseEntity.ok(service.searchByVendor(
                vendorId, search, status, type, priority, fromDate, toDate, pageable
        ));
    }
}

