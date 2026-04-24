package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotService;
import com.beforeitgoes.backend.dto.recyclage.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/waste-lots")
@RequiredArgsConstructor
public class WasteLotController {

    private final WasteLotService wasteLotService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public WasteLot createWasteLot(@RequestBody WasteLot wasteLot, Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Authenticated user not found");
        }

        String email = principal.getName();

        User vendor = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        return wasteLotService.createWasteLot(wasteLot, vendor.getId());
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public List<WasteLot> getMyWasteLots(Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Authenticated user not found");
        }

        String email = principal.getName();

        User vendor = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        return wasteLotService.getWasteLotsByVendor(vendor.getId());
    }

    @PutMapping("/{id}/status")
    public WasteLot updateStatus(@PathVariable Long id, @RequestParam WasteLotStatus status) {
        return wasteLotService.updateWasteLotStatus(id, status);
    }

    @PutMapping("/{id}/assign-partner/{partnerId}")
    @PreAuthorize("hasRole('ADMIN')")
    public WasteLot assignPartner(@PathVariable Long id, @PathVariable Long partnerId) {
        return wasteLotService.assignPartner(id, partnerId);
    }

    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public WasteLot updateWasteLot(
            @PathVariable Long id,
            @RequestBody WasteLot updatedWasteLot,
            Principal principal
    ) {
        String email = principal.getName();

        User vendor = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        return wasteLotService.updateWasteLot(id, updatedWasteLot, vendor.getId());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public void deleteWasteLot(@PathVariable Long id, Principal principal) {
        String email = principal.getName();

        User vendor = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        wasteLotService.deleteWasteLotByVendor(id, vendor.getId());
    }

    @GetMapping
    public List<WasteLot> getAllWasteLots() {
        return wasteLotService.getAllWasteLots();
    }

    @GetMapping("/{id}/report")
    public WasteLotReportDTO getWasteLotReport(@PathVariable Long id) {
        return wasteLotService.getWasteLotReport(id);
    }

    @GetMapping("/{id:\\d+}")
    public WasteLot getWasteLotById(@PathVariable Long id) {
        return wasteLotService.getWasteLotById(id);
    }

    @GetMapping("/vendor/{vendorId}")
    public List<WasteLot> getWasteLotsByVendor(@PathVariable Long vendorId) {
        return wasteLotService.getWasteLotsByVendor(vendorId);
    }

    @GetMapping("/status/{status}")
    public List<WasteLot> getWasteLotsByStatus(@PathVariable WasteLotStatus status) {
        return wasteLotService.getWasteLotsByStatus(status);
    }

    @GetMapping("/assigned-to-me")
    @PreAuthorize("isAuthenticated()")
    public List<WasteLot> getAssignedWasteLots(Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Authenticated user not found");
        }

        String email = principal.getName();

        User partner = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        return wasteLotService.getWasteLotsByRecyclePartner(partner.getId());
    }

    @GetMapping("/processable")
    @PreAuthorize("isAuthenticated()")
    public List<WasteLot> getProcessableWasteLots(Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Authenticated user not found");
        }

        String email = principal.getName();

        User partner = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        return wasteLotService.getProcessableWasteLotsByRecyclePartner(partner.getId());
    }

    @PostMapping("/{id}/claim")
    @PreAuthorize("isAuthenticated()")
    public WasteLot claimWasteLot(@PathVariable Long id, Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Authenticated user not found");
        }

        String email = principal.getName();

        User partner = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        return wasteLotService.claimWasteLot(id, partner.getId());
    }

    @GetMapping("/available")
    @PreAuthorize("isAuthenticated()")
    public List<WasteLot> getAvailableWasteLots() {
        return wasteLotService.getWasteLotsByStatus(WasteLotStatus.DECLARED);
    }


    @PutMapping("/{id}/collect")
    public ResponseEntity<WasteLot> confirmCollection(
            @PathVariable Long id,
            @RequestBody CollectionConfirmationRequest request
    ) {
        return ResponseEntity.ok(wasteLotService.confirmCollection(id, request));
    }

    @PutMapping("/{id}/sort")
    public ResponseEntity<WasteLot> sortWasteLot(
            @PathVariable Long id,
            @RequestBody WasteSortingRequest request
    ) {
        return ResponseEntity.ok(wasteLotService.sortWasteLot(id, request));
    }

    @PostMapping("/{id}/estimate-treatment")
    public ResponseEntity<TreatmentEstimateResponse> estimateTreatment(@PathVariable Long id) {
        return ResponseEntity.ok(wasteLotService.estimateTreatment(id));
    }

    @PutMapping("/{id}/start-treatment")
    public ResponseEntity<WasteLot> startTreatment(
            @PathVariable Long id,
            @RequestBody StartTreatmentRequest request
    ) {
        return ResponseEntity.ok(wasteLotService.startTreatment(id, request));
    }

    @PutMapping("/{id}/complete-treatment")
    public ResponseEntity<WasteLot> completeTreatment(
            @PathVariable Long id,
            @RequestBody CompleteTreatmentRequest request
    ) {
        return ResponseEntity.ok(wasteLotService.completeTreatment(id, request));
    }

    @PutMapping("/{id}/deliver")
    public ResponseEntity<WasteLot> deliverWasteLot(
            @PathVariable Long id,
            @RequestBody DeliverWasteLotRequest request
    ) {
        return ResponseEntity.ok(wasteLotService.deliverWasteLot(id, request));
    }
}