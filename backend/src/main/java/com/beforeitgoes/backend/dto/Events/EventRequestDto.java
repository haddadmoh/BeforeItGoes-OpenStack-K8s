package com.beforeitgoes.backend.dto.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
public class EventRequestDto {
    private String title;
    private String description;
    private String location;
    private Double latitude;
    private Double longitude;
    private String locationLabel;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private EventCategory category;
    private Integer maxParticipants;
}