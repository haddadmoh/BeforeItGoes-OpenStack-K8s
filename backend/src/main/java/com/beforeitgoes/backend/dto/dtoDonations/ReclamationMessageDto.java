package com.beforeitgoes.backend.dto.dtoDonations;

import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReclamationMessageDto {
    private Long id;
    private Long reclamationId;
    private String content;
    private String senderEmail;
    private String senderFullName;
    private String senderRole;
    private LocalDateTime sentAt;
}