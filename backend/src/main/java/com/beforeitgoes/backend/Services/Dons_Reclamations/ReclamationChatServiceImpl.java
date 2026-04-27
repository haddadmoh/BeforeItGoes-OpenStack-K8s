package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationMessage;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationMessageRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.Dons_Reclamations.Notifications.NotificationService;
import com.beforeitgoes.backend.dto.dtoDonations.NotificationDto;
import com.beforeitgoes.backend.dto.dtoDonations.ReclamationMessageDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReclamationChatServiceImpl implements ReclamationChatService {

    private final ReclamationMessageRepository messageRepo;
    private final ReclamationRepository reclamationRepo;
    private final UserRepository userRepo;
    private final NotificationService notificationService;
    private final ModerationService moderationService;


    @Override
    public ReclamationMessageDto sendMessage(Long reclamationId, Long senderId, String content) {
        Reclamation reclamation = reclamationRepo.findById(reclamationId)
                .orElseThrow(() -> new RuntimeException("Reclamation not found: " + reclamationId));

        User sender = userRepo.findById(senderId)
                .orElseThrow(() -> new RuntimeException("User not found: " + senderId));

        // ✅ Modération
        moderationService.checkContent(content);

        ReclamationMessage message = ReclamationMessage.builder()
                .reclamation(reclamation)
                .sender(sender)
                .content(content)
                .senderRole(sender.getRole().name())
                .build();

        ReclamationMessage saved = messageRepo.save(message);

        NotificationDto notification = NotificationDto.builder()
                .type("NEW_MESSAGE")
                .message(sender.getFullName() + " sent a message on reclamation #" + reclamationId)
                .reclamationId(reclamationId)
                .status(sender.getRole().name())
                .timestamp(java.time.LocalDateTime.now())
                .build();

        if (sender.getRole().name().equals("CLIENT")) {
            // ✅ Client envoie → notifie le client lui-même (confirmation)
            notificationService.sendToUser(reclamation.getClient().getEmail(), notification);
            // ✅ Notifie aussi TOUS les admins via topic
            notificationService.sendToAdmins(notification);
        } else {
            // ✅ Admin envoie → notifie seulement le client
            notificationService.sendToUser(reclamation.getClient().getEmail(), notification);
        }

        return toDto(saved);
    }

    @Override
    public List<ReclamationMessageDto> getMessages(Long reclamationId) {
        return messageRepo.findByReclamation_IdOrderBySentAtAsc(reclamationId)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    private ReclamationMessageDto toDto(ReclamationMessage m) {
        return ReclamationMessageDto.builder()
                .id(m.getId())
                .reclamationId(m.getReclamation().getId())
                .content(m.getContent())
                .senderEmail(m.getSender().getEmail())
                .senderFullName(m.getSender().getFullName())
                .senderRole(m.getSenderRole())
                .sentAt(m.getSentAt())
                .build();
    }
}