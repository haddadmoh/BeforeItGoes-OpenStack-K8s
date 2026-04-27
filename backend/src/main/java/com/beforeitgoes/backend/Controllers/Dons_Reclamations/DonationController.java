package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.beforeitgoes.backend.Services.Dons_Reclamations.DonationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/donations")
@RequiredArgsConstructor
public class DonationController {

    private final DonationService service;

    // ✅ Créer un don
    @PostMapping
    public ResponseEntity<Donation> create(
            @RequestBody Donation donation,
            @RequestParam Long vendorId,
            @RequestParam Long offerId,
            @RequestParam(required = false) Long associationId) {
        return ResponseEntity.ok(service.create(donation, vendorId, offerId, associationId));
    }

    // ✅ Lister tous les dons paginés (ADMIN)
    @GetMapping
    public ResponseEntity<Page<Donation>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "desc") String sort) {
        var direction = "asc".equalsIgnoreCase(sort)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        var pageable = PageRequest.of(page, size, Sort.by(direction, "createdAt"));
        return ResponseEntity.ok(service.getAll(status, pageable));
    }

    // ✅ Lister les dons d'un vendor (VENDOR)
    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<Page<Donation>> getByVendor(
            @PathVariable Long vendorId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "desc") String sort) {
        var direction = "asc".equalsIgnoreCase(sort)
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        var pageable = PageRequest.of(page, size, Sort.by(direction, "createdAt"));
        return ResponseEntity.ok(service.getByVendor(vendorId, pageable));
    }

    // ✅ Récupérer un don par ID
    @GetMapping("/{id}")
    public ResponseEntity<Donation> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    // ✅ Modifier un don
    @PutMapping("/{id}")
    public ResponseEntity<Donation> update(
            @PathVariable Long id,
            @RequestBody Donation donation) {
        return ResponseEntity.ok(service.update(id, donation));
    }

    // ✅ Changer le status (ADMIN) — accepte une raison optionnelle (obligatoire si ANNULEE)
    @PutMapping("/{id}/status")
    public ResponseEntity<Donation> changerStatus(
            @PathVariable Long id,
            @RequestParam DonationStatus status,
            @RequestParam(required = false) String reason) {
        return ResponseEntity.ok(service.changerStatus(id, status, reason));
    }

    // ✅ Supprimer un don
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
    // ✅ NEW : recherche avancée pour un vendor avec tous les filtres
    @GetMapping("/vendor/{vendorId}/search")
    public ResponseEntity<Page<Donation>> searchByVendor(
            @PathVariable Long vendorId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) DonationStatus status,
            @RequestParam(required = false) Long associationId,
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
                vendorId, search, status, associationId, fromDate, toDate, pageable
        ));
    }
}