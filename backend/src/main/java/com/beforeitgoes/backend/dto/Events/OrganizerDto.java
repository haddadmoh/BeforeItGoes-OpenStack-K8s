package com.beforeitgoes.backend.dto.Events;

import com.beforeitgoes.backend.Entities.User;
import lombok.Getter;

@Getter
public class OrganizerDto {
    private final Long id;
    private final String fullName;
    private final String email;

    public OrganizerDto(User user) {
        this.id       = user.getId();
        this.fullName = user.getFullName();
        this.email    = user.getEmail();
    }
}