package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Services.recyclage.WasteLotService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/waste-lots")
@RequiredArgsConstructor
public class WasteLotController {

    private final WasteLotService wasteLotService;

    @PostMapping
    public WasteLot createWasteLot(@RequestBody WasteLot wasteLot, @RequestParam Long vendorId) {
        return wasteLotService.createWasteLot(wasteLot, vendorId);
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