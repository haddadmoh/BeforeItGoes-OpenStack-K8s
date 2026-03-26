package com.beforeitgoes.backend.dto.Events;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventStatsDto {

    // ─── Event counts ─────────────────────────────
    private long totalEvents;
    private long upcomingEvents;
    private long ongoingEvents;
    private long finishedEvents;
    private long cancelledEvents;

    // ─── Events by category ───────────────────────
    private long marketEvents;
    private long workshopEvents;
    private long campaignEvents;
    private long collectionEvents;
    private long otherEvents;

    // ─── Participation stats ──────────────────────
    private long totalParticipations;
    private long registeredParticipations;
    private long attendedParticipations;
    private long cancelledParticipations;

    // ─── Highlights ───────────────────────────────
    private String mostPopularEventTitle;
    private long mostPopularEventParticipantCount;
}