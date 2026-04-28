package com.beforeitgoes.backend.dto.dashboard;

public record RecentActivityDto(
        String type,
        String title,
        String description,
        String date,
        String route
) {
}
