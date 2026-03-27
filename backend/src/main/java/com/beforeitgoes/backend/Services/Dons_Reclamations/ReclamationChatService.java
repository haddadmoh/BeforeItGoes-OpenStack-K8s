package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.dto.dtoDonations.ReclamationMessageDto;
import java.util.List;

public interface ReclamationChatService {
    ReclamationMessageDto sendMessage(Long reclamationId, Long senderId, String content);
    List<ReclamationMessageDto> getMessages(Long reclamationId);
}