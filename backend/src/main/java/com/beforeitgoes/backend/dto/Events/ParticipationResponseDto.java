package com.beforeitgoes.backend.dto.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class ParticipationResponseDto {
    private final Long id;
    private final ParticipationStatus status;
    private final LocalDateTime registeredAt;
    private final LocalDateTime cancelledAt;
    private final String qrToken;
    private final EventResponseDto event;
    private final OrganizerDto user;

    public ParticipationResponseDto(EventParticipation p) {
        this.id           = p.getId();
        this.status       = p.getStatus();
        this.registeredAt = p.getRegisteredAt();
        this.cancelledAt  = p.getCancelledAt();
        this.qrToken      = p.getQrToken();
        this.event        = p.getEvent() != null ? new EventResponseDto(p.getEvent()) : null;
        this.user = p.getUser() != null ? new OrganizerDto(p.getUser()) : null;
    }
}