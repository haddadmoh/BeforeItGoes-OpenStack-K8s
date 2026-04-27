package com.beforeitgoes.backend.Controllers.Assistant;

import com.beforeitgoes.backend.Services.Assistant.AssistantService;
import com.beforeitgoes.backend.dto.assistant.AssistantAutocompleteRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantAutocompleteResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantAutocompleteSelectionRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantChatRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantChatResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantHealthResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantRouteSuggestionsRequestDto;
import com.beforeitgoes.backend.dto.assistant.AssistantRouteSuggestionsResponseDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    @PostMapping("/chat")
    public ResponseEntity<AssistantChatResponseDto> chat(
            @Valid @RequestBody AssistantChatRequestDto requestDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(assistantService.chat(requestDto, currentUser));
    }

    @PostMapping("/autocomplete")
    public ResponseEntity<AssistantAutocompleteResponseDto> autocomplete(
            @Valid @RequestBody AssistantAutocompleteRequestDto requestDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(assistantService.autocomplete(requestDto, currentUser));
    }

    @PostMapping("/autocomplete/select")
    public ResponseEntity<Void> recordSelection(
            @Valid @RequestBody AssistantAutocompleteSelectionRequestDto requestDto
    ) {
        assistantService.recordAutocompleteSelection();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/route-suggestions")
    public ResponseEntity<AssistantRouteSuggestionsResponseDto> routeSuggestions(
            @Valid @RequestBody AssistantRouteSuggestionsRequestDto requestDto,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(assistantService.routeSuggestions(requestDto, currentUser));
    }

    @GetMapping("/health")
    public ResponseEntity<AssistantHealthResponseDto> health() {
        return ResponseEntity.ok(assistantService.health());
    }
}
