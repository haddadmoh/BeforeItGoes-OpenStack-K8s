package com.beforeitgoes.backend.Repositories.Events;

import com.beforeitgoes.backend.Entities.Events.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
}