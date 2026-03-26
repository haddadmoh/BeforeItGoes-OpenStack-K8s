package com.beforeitgoes.backend.Repositories.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    // Count events by status
    long countByStatus(EventStatus status);

    // Count events by category
    long countByCategory(EventCategory category);

    // Find event with most participations
    @Query("SELECT e FROM Event e LEFT JOIN e.participations p GROUP BY e ORDER BY COUNT(p) DESC LIMIT 1")
    Event findMostPopularEvent();
}