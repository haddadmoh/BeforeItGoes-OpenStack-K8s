package com.beforeitgoes.backend.Repositories.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.EventCategory;
import com.beforeitgoes.backend.Entities.Events.Enums.EventStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    // Count events by status
    long countByStatus(EventStatus status);

    // Count events by category
    long countByCategory(EventCategory category);

    // Find event with most participations
    @Query("SELECT e FROM Event e LEFT JOIN e.participations p GROUP BY e ORDER BY COUNT(p) DESC LIMIT 1")
    Event findMostPopularEvent();

    @Query("SELECT e FROM Event e " +
            "WHERE (:search = '' OR LOWER(e.title) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "OR LOWER(e.location) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "AND (:status = '' OR CAST(e.status AS string) = :status) " +
            "AND (:category = '' OR CAST(e.category AS string) = :category) " +
            "ORDER BY e.createdAt DESC")
    Page<Event> findByFilters(
            @Param("search") String search,
            @Param("status") String status,
            @Param("category") String category,
            Pageable pageable);

    @Query("SELECT COUNT(e) FROM Event e WHERE e.startDate BETWEEN :start AND :end")
    long countEventsInRange(@Param("start") LocalDateTime start,
                            @Param("end")   LocalDateTime end);

    @Query("SELECT e FROM Event e " +
            "WHERE CAST(e.status AS string) IN ('UPCOMING','ONGOING') " +
            "ORDER BY e.startDate ASC")
    List<Event> findUpcomingAndOngoing(Pageable pageable);
}