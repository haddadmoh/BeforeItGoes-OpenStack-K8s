package com.beforeitgoes.backend.dto.Notif;


import com.beforeitgoes.backend.Entities.Abonnement.NotificationType;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDTO {
    private Long id;
    private String message;
    private LocalDateTime dateExpiration;
    private boolean isRead;
    private Long subscriptionId;
    private NotificationType type;
    private Long userId; // 🔹 ajouter ici
}
