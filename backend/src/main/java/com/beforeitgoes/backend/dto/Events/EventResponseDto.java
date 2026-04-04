package com.beforeitgoes.backend.dto.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class EventResponseDto {
    private final Long id;
    private final String title;
    private final String description;
    private final String location;
    private final Double latitude;
    private final Double longitude;
    private final String locationLabel;
    private final LocalDateTime startDate;
    private final LocalDateTime endDate;
    private final EventCategory category;
    private final EventStatus status;
    private final Integer maxParticipants;
    private final Integer availableSpots;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;
    private final OrganizerDto organizer;

    public EventResponseDto(Event event) {
        this.id             = event.getId();
        this.title          = event.getTitle();
        this.description    = event.getDescription();
        this.location       = event.getLocation();
        this.latitude       = event.getLatitude();
        this.longitude      = event.getLongitude();
        this.locationLabel  = event.getLocationLabel();
        this.startDate      = event.getStartDate();
        this.endDate        = event.getEndDate();
        this.category       = event.getCategory();
        this.status         = event.getStatus();
        this.maxParticipants = event.getMaxParticipants();
        this.availableSpots = event.getAvailableSpots();
        this.createdAt      = event.getCreatedAt();
        this.updatedAt      = event.getUpdatedAt();
        this.organizer      = event.getOrganizer() != null
                ? new OrganizerDto(event.getOrganizer())
                : null;
    }
}