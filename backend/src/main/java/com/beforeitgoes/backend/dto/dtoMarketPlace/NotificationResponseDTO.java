package com.beforeitgoes.backend.dto.dtoMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.NotificationType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class NotificationResponseDTO {

    private Long              id;
    private Long              userId;
    private String            message;
    private NotificationType  type;
    private Long              reservationId;
    private boolean           isRead;
    private LocalDateTime     createdAt;
}