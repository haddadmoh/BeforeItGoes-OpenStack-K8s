package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.Services.PublicDirectoryService;
import com.beforeitgoes.backend.dto.users.PublicDirectoryUserResponseDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicDirectoryController {

    private final PublicDirectoryService publicDirectoryService;

    public PublicDirectoryController(PublicDirectoryService publicDirectoryService) {
        this.publicDirectoryService = publicDirectoryService;
    }

    @GetMapping("/vendors")
    public ResponseEntity<List<PublicDirectoryUserResponseDto>> getVendors() {
        return ResponseEntity.ok(publicDirectoryService.getActiveVendors());
    }

    @GetMapping("/recycle-partners")
    public ResponseEntity<List<PublicDirectoryUserResponseDto>> getRecyclePartners() {
        return ResponseEntity.ok(publicDirectoryService.getActiveRecyclePartners());
    }
}
