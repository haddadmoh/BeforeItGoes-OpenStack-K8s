package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotMessageService;
import com.beforeitgoes.backend.dto.recyclage.MessageResponseDTO;
import com.beforeitgoes.backend.dto.recyclage.SendWasteLotMessageRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/waste-lot-messages")
@RequiredArgsConstructor
public class WasteLotMessageController {

    private final WasteLotMessageService wasteLotMessageService;
    private final UserRepository userRepository;

    @GetMapping("/{wasteLotId}")
    @PreAuthorize("isAuthenticated()")
    public List<MessageResponseDTO> getConversation(@PathVariable Long wasteLotId, Principal principal) {
        User currentUser = userRepository.findByEmailIgnoreCase(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return wasteLotMessageService.getConversation(wasteLotId, currentUser.getId());
    }

    @PostMapping("/{wasteLotId}")
    @PreAuthorize("isAuthenticated()")
    public MessageResponseDTO sendMessage(
            @PathVariable Long wasteLotId,
            @RequestBody SendWasteLotMessageRequest request,
            Principal principal
    ) {
        User currentUser = userRepository.findByEmailIgnoreCase(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return wasteLotMessageService.sendMessage(wasteLotId, currentUser.getId(), request.getContent());
    }
}