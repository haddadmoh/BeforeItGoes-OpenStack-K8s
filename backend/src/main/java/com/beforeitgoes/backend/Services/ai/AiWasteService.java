package com.beforeitgoes.backend.Services.ai;

import com.beforeitgoes.backend.dto.ai.AiWasteResponse;
import org.springframework.web.multipart.MultipartFile;

public interface AiWasteService {
    AiWasteResponse analyzeImage(MultipartFile file);
}