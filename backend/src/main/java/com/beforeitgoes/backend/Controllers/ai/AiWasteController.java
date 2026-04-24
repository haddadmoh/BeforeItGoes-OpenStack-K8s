package com.beforeitgoes.backend.Controllers.ai;

import com.beforeitgoes.backend.Services.ai.AiWasteService;
import com.beforeitgoes.backend.dto.ai.AiWasteResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/ai/waste")
@RequiredArgsConstructor
public class AiWasteController {

    private final AiWasteService aiWasteService;

    @PostMapping(value = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    public AiWasteResponse analyze(@RequestPart("file") MultipartFile file) {
        return aiWasteService.analyzeImage(file);
    }
}