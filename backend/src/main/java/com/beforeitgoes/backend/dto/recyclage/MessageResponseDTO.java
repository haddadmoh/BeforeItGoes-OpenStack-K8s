package com.beforeitgoes.backend.dto.recyclage;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class MessageResponseDTO {
    private Long id;
    private Long wasteLotId;

    private Long senderId;
    private String senderName;
    private String senderEmail;

    private Long receiverId;
    private String receiverName;
    private String receiverEmail;

    private String content;
    private Boolean isRead;
    private LocalDateTime sentAt;
}