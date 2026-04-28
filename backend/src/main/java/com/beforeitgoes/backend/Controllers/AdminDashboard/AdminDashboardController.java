package com.beforeitgoes.backend.Controllers.AdminDashboard;

import com.beforeitgoes.backend.Services.AdminDashboard.AdminDashboardService;
import com.beforeitgoes.backend.dto.dashboard.DashboardOverviewDto;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {
    private final AdminDashboardService dashboardService;

    public AdminDashboardController(AdminDashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/overview")
    @PreAuthorize("hasRole('ADMIN')")
    public DashboardOverviewDto overview() {
        return dashboardService.getOverview();
    }
}
