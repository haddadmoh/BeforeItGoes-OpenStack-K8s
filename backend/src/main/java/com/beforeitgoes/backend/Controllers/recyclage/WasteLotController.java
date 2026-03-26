package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotService;
import lombok.RequiredArgsConstructor;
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

    @PutMapping("/{id}/assign-partner/{partnerId}")
    public WasteLot assignRecyclePartner(@PathVariable Long id, @PathVariable Long partnerId) {
        return wasteLotService.assignRecyclePartner(id, partnerId);
    }

    @PutMapping("/{id}/status")
    public WasteLot updateStatus(@PathVariable Long id, @RequestParam WasteLotStatus status) {
        return wasteLotService.updateWasteLotStatus(id, status);
    }

    @GetMapping
    public List<WasteLot> getAllWasteLots() {
        return wasteLotService.getAllWasteLots();
    }

    @GetMapping("/{id}")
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

    @DeleteMapping("/{id}")
    public void deleteWasteLot(@PathVariable Long id) {
        wasteLotService.deleteWasteLot(id);
    }
}