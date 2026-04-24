package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.dto.recyclage.MessageResponseDTO;

import java.util.List;

public interface WasteLotMessageService {
    List<MessageResponseDTO> getConversation(Long wasteLotId, Long currentUserId);
    MessageResponseDTO sendMessage(Long wasteLotId, Long currentUserId, String content);
}