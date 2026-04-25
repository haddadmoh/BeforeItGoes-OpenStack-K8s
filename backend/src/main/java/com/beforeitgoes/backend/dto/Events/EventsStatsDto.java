package com.beforeitgoes.backend.dto.Events;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventsStatsDto {
    private long totalEvents;         // all events, any status
    private long activeEvents;        // UPCOMING + ONGOING + FULL
    private long eventsThisMonth;     // startDate in current calendar month
}