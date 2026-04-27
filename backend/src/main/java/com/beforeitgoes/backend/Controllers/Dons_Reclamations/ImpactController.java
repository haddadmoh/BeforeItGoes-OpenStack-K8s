package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.ImpactService;
import com.beforeitgoes.backend.dto.dtoDonations.ImpactDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/impact")
@RequiredArgsConstructor
public class ImpactController {

    private final ImpactService impactService;

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<ImpactDto> getVendorImpact(@PathVariable Long vendorId) {
        return ResponseEntity.ok(impactService.getVendorImpact(vendorId));
    }
}