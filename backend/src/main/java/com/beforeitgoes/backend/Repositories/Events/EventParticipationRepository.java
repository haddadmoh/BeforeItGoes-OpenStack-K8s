package com.beforeitgoes.backend.Repositories.Events;

import com.beforeitgoes.backend.Entities.Events.Enums.ParticipationStatus;
import com.beforeitgoes.backend.Entities.Events.EventParticipation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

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
}