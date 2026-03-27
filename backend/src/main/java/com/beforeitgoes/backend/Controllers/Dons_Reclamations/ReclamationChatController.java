package com.beforeitgoes.backend.Controllers.Dons_Reclamations;

import com.beforeitgoes.backend.Services.Dons_Reclamations.ReclamationChatService;
import com.beforeitgoes.backend.dto.dtoDonations.ReclamationMessageDto;
import com.beforeitgoes.backend.dto.dtoDonations.SendMessageDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reclamations")
@RequiredArgsConstructor
public class ReclamationChatController {

    private final ReclamationChatService chatService;

    @GetMapping("/{id}/messages")
    public ResponseEntity<List<ReclamationMessageDto>> getMessages(@PathVariable Long id) {
        return ResponseEntity.ok(chatService.getMessages(id));
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<ReclamationMessageDto> sendMessage(
            @PathVariable Long id,
            @RequestBody SendMessageDto dto) {
        return ResponseEntity.ok(chatService.sendMessage(id, dto.getSenderId(), dto.getContent()));
    }
}