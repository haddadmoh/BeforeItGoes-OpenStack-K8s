package com.beforeitgoes.backend.dto.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpcomingEventDto {
    private Long id;
    private String title;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private EventStatus status;
    private EventCategory category;
    private Integer maxParticipants;     // null = unlimited
    private Integer availableSpots;
    private long registeredCount;        // how many REGISTERED participations

    public static UpcomingEventDto from(Event e, long registeredCount) {
        return UpcomingEventDto.builder()
                .id(e.getId())
                .title(e.getTitle())
                .startDate(e.getStartDate())
                .endDate(e.getEndDate())
                .status(e.getStatus())
                .category(e.getCategory())
                .maxParticipants(e.getMaxParticipants())
                .availableSpots(e.getAvailableSpots())
                .registeredCount(registeredCount)
                .build();
    }
}