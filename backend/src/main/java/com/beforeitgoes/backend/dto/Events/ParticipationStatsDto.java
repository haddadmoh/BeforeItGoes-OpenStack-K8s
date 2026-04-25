package com.beforeitgoes.backend.dto.Events;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParticipationStatsDto {
    private long totalRegistrations;      // all participations, any status
    private long activeRegistrations;     // REGISTERED + event UPCOMING/ONGOING
    private long attendedCount;           // all ATTENDED, all time
    private double attendanceRate;        // 0–100, rounded to 1 decimal, 0 if no finished events
}