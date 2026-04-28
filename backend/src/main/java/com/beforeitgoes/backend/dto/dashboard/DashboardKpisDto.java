package com.beforeitgoes.backend.dto.dashboard;

public record DashboardKpisDto(
        long totalUsers,
        long totalVendors,
        long totalClients,
        long totalRecyclePartners,
        long activeOffers,
        long totalReservations,
        long totalDonations,
        long pendingDonations,
        long deliveredDonations,
        long totalAssociations,
        long openReclamations,
        long resolvedReclamations,
        long wasteLots,
        long recycledLots,
        long collections,
        long events,
        long activeSubscriptions,
        double estimatedCo2SavedKg,
        double compostProducedKg
) {
}
