package com.beforeitgoes.backend.dto.dtoDonations;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDto {
    private String type;
    private String message;
    private Long reclamationId;
    private String status;
    private LocalDateTime timestamp;
}