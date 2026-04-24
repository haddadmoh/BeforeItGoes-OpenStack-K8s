package com.beforeitgoes.backend.Services.ai.impl;

import com.beforeitgoes.backend.Services.ai.AiWasteService;
import com.beforeitgoes.backend.dto.ai.AiWasteResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class AiWasteServiceImpl implements AiWasteService {

    private final WebClient webClient;

    public AiWasteServiceImpl() {
        this.webClient = WebClient.builder()
                .baseUrl("http://localhost:8001")
                .build();
    }

    @Override
    public AiWasteResponse analyzeImage(MultipartFile file) {
        try {
            return webClient.post()
                    .uri("/analyze")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(BodyInserters.fromMultipartData("file", file.getResource()))
                    .retrieve()
                    .bodyToMono(AiWasteResponse.class)
                    .block();

        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("AI service failed. Make sure Python API is running on http://localhost:8001");
        }
    }
}