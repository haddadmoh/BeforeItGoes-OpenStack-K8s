package com.beforeitgoes.backend.dto.dashboard;

import java.util.List;

public record DashboardChartsDto(
        List<ChartSliceDto> usersByRole,
        List<ChartSliceDto> offersByStatus,
        List<ChartSliceDto> donationsByStatus,
        List<ChartSliceDto> reclamationsByStatus,
        List<ChartSliceDto> wasteLotsByStatus,
        List<MonthlyPointDto> monthlyReservations,
        List<MonthlyPointDto> monthlyDonations,
        List<MonthlyPointDto> monthlyReclamations,
        List<MonthlyPointDto> monthlyWasteLots,
        List<MonthlyPointDto> monthlyActivity,
        List<RankingItemDto> topVendorsByOffers,
        List<RankingItemDto> topAssociationsByDonations
) {
}
