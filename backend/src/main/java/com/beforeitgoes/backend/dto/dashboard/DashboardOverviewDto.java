package com.beforeitgoes.backend.dto.dashboard;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record DashboardOverviewDto(
        DashboardKpisDto kpis,
        DashboardChartsDto charts,
        List<RecentActivityDto> recentActivity,
        Map<String, String> health,
        LocalDateTime generatedAt
) {
}
