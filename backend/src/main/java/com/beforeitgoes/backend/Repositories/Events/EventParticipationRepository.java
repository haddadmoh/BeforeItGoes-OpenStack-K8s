package com.beforeitgoes.backend.Repositories.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

@Repository
public interface EventParticipationRepository extends JpaRepository<EventParticipation, Long> {

    // Count participations by status
    long countByStatus(ParticipationStatus status);

    // All participations for a given user
    List<EventParticipation> findByUserId(Long userId);

    // Check if a user is already registered to an event
    Optional<EventParticipation> findByUserIdAndEventId(Long userId, Long eventId);

    // Check if a user is already registered to an event
    Optional<EventParticipation> findByQrToken(String qrToken);

    @Query("SELECT p FROM EventParticipation p " +
            "WHERE (:search = '' OR LOWER(p.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "OR LOWER(p.event.title) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "AND (:status = '' OR CAST(p.status AS string) = :status) " +
            "AND (:category = '' OR CAST(p.event.category AS string) = :category)")
    Page<EventParticipation> findByFilters(
            @Param("search") String search,
            @Param("status") String status,
            @Param("category") String category,
            Pageable pageable);

    // Count participations for a specific event with a specific status
    long countByEventIdAndStatus(Long eventId, ParticipationStatus status);

    // Active registrations: REGISTERED + event is UPCOMING or ONGOING
    @Query("SELECT COUNT(p) FROM EventParticipation p " +
            "WHERE CAST(p.status AS string) = 'REGISTERED' " +
            "AND CAST(p.event.status AS string) IN ('UPCOMING','ONGOING')")
    long countActiveRegistrations();

    // No-shows: REGISTERED for an event that already FINISHED (used for attendance rate)
    @Query("SELECT COUNT(p) FROM EventParticipation p " +
            "WHERE CAST(p.status AS string) = 'REGISTERED' " +
            "AND CAST(p.event.status AS string) = 'FINISHED'")
    long countNoShows();
}