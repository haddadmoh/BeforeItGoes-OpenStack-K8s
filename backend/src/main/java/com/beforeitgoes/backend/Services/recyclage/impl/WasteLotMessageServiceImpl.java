package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotMessage;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotMessageRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotMessageService;
import com.beforeitgoes.backend.dto.recyclage.MessageResponseDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WasteLotMessageServiceImpl implements WasteLotMessageService {

    private final WasteLotRepository wasteLotRepository;
    private final WasteLotMessageRepository wasteLotMessageRepository;
    private final UserRepository userRepository;

    @Override
    public List<MessageResponseDTO> getConversation(Long wasteLotId, Long currentUserId) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean isVendor = wasteLot.getVendor() != null && wasteLot.getVendor().getId().equals(currentUser.getId());
        boolean isPartner =
                wasteLot.getRecyclePartner() != null && wasteLot.getRecyclePartner().getId().equals(currentUser.getId());

        boolean canAccessAsAvailablePartner =
                "RECYCLE_PARTNER".equals(currentUser.getRole().name()) &&
                        "DECLARED".equals(wasteLot.getStatus().name());

        if (!isVendor && !isPartner && !canAccessAsAvailablePartner) {
            throw new RuntimeException("Unauthorized access to this conversation");
        }

        return wasteLotMessageRepository.findByWasteLotIdOrderBySentAtAsc(wasteLotId)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Override
    public MessageResponseDTO sendMessage(Long wasteLotId, Long currentUserId, String content) {
        if (content == null || content.trim().isEmpty()) {
            throw new RuntimeException("Message content is required");
        }

        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        User receiver;

        boolean isVendor = wasteLot.getVendor() != null && wasteLot.getVendor().getId().equals(currentUser.getId());
        boolean isPartner =
                wasteLot.getRecyclePartner() != null && wasteLot.getRecyclePartner().getId().equals(currentUser.getId());

        boolean partnerCanStartConversation =
                "RECYCLE_PARTNER".equals(currentUser.getRole().name()) &&
                        "DECLARED".equals(wasteLot.getStatus().name());

        if (isVendor) {
            if (wasteLot.getRecyclePartner() != null) {
                receiver = wasteLot.getRecyclePartner();
            } else {
                WasteLotMessage lastPartnerMessage = wasteLotMessageRepository
                        .findTopByWasteLotIdAndSenderIdNotOrderBySentAtDesc(wasteLotId, currentUser.getId())
                        .orElseThrow(() -> new RuntimeException("No partner has contacted you yet for this waste lot"));

                if (lastPartnerMessage.getSender() == null) {
                    throw new RuntimeException("No valid partner recipient found for this waste lot");
                }

                receiver = lastPartnerMessage.getSender();
            }
        } else if (isPartner) {
            receiver = wasteLot.getVendor();
        } else if (partnerCanStartConversation) {
            receiver = wasteLot.getVendor();
        } else {
            throw new RuntimeException("Unauthorized to send message for this waste lot");
        }

        WasteLotMessage message = WasteLotMessage.builder()
                .wasteLot(wasteLot)
                .sender(currentUser)
                .receiver(receiver)
                .content(content.trim())
                .build();

        WasteLotMessage savedMessage = wasteLotMessageRepository.save(message);
        return toDTO(savedMessage);
    }

    private MessageResponseDTO toDTO(WasteLotMessage message) {
        return MessageResponseDTO.builder()
                .id(message.getId())
                .wasteLotId(message.getWasteLot() != null ? message.getWasteLot().getId() : null)

                .senderId(message.getSender() != null ? message.getSender().getId() : null)
                .senderName(message.getSender() != null ? message.getSender().getFullName() : null)
                .senderEmail(message.getSender() != null ? message.getSender().getEmail() : null)

                .receiverId(message.getReceiver() != null ? message.getReceiver().getId() : null)
                .receiverName(message.getReceiver() != null ? message.getReceiver().getFullName() : null)
                .receiverEmail(message.getReceiver() != null ? message.getReceiver().getEmail() : null)

                .content(message.getContent())
                .isRead(message.getIsRead())
                .sentAt(message.getSentAt())
                .build();
    }
}