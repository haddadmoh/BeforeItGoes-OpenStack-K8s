package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.UnauthorizedRoleException;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.*;
import com.beforeitgoes.backend.Services.servicesMarketPlace.AnalyticsService;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReviewRepository;
import com.beforeitgoes.backend.dto.dtoMarketPlace.AdminAnalyticsDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.VendorAnalyticsDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnalyticsServiceImpl implements AnalyticsService {

    private final UserRepository         userRepository;
    private final OfferRepository        offerRepository;
    private final ReservationRepository  reservationRepository;
    private final DeliveryRepository     deliveryRepository;
    private final DeliveryManRepository  deliveryManRepository;
    private final ReviewRepository        reviewRepository;

    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    // ── VENDOR ────────────────────────────────────────────────────────────────

    @Override
    public VendorAnalyticsDTO getVendorAnalytics(String vendorEmail) {
        User vendor = userRepository.findByEmailIgnoreCase(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor not found: " + vendorEmail));
        if (vendor.getRole() != Role.VENDOR)
            throw new UnauthorizedRoleException("Only VENDOR users can access vendor analytics.");

        Long vendorId = vendor.getId();
        List<Reservation> allOrders  = reservationRepository.findByOfferVendorId(vendorId);
        List<Offer>       allOffers  = offerRepository.findByVendorId(vendorId);

        LocalDateTime now            = LocalDateTime.now();
        LocalDateTime startOfMonth   = now.withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime startLastMonth = startOfMonth.minusMonths(1);

        List<Reservation> collectedOrders = allOrders.stream()
                .filter(r -> r.getStatus() == ReservationStatus.COLLECTED)
                .collect(Collectors.toList());

        double totalRevenue     = collectedOrders.stream().mapToDouble(Reservation::getTotalPrice).sum();
        double revenueThisMonth = collectedOrders.stream()
                .filter(r -> !r.getCreatedAt().isBefore(startOfMonth))
                .mapToDouble(Reservation::getTotalPrice).sum();
        double revenueLastMonth = collectedOrders.stream()
                .filter(r -> !r.getCreatedAt().isBefore(startLastMonth) && r.getCreatedAt().isBefore(startOfMonth))
                .mapToDouble(Reservation::getTotalPrice).sum();

        double growthPct = revenueLastMonth > 0
                ? ((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100.0
                : (revenueThisMonth > 0 ? 100.0 : 0.0);

        long totalOrders     = allOrders.size();
        long ordersThisMonth = allOrders.stream()
                .filter(r -> !r.getCreatedAt().isBefore(startOfMonth)).count();
        long pendingCount    = allOrders.stream().filter(r -> r.getStatus() == ReservationStatus.PENDING).count();
        long confirmedCount  = allOrders.stream().filter(r -> r.getStatus() == ReservationStatus.CONFIRMED).count();
        long collectedCount  = collectedOrders.size();
        long cancelledCount  = allOrders.stream().filter(r -> r.getStatus() == ReservationStatus.CANCELLED).count();

        long totalOffersCount  = allOffers.size();
        long activeOffersCount = allOffers.stream().filter(o -> o.getStatus() == OfferStatus.ACTIVE).count();
        long soldOutCount      = allOffers.stream().filter(o -> o.getStatus() == OfferStatus.SOLD_OUT).count();

        double avgOrderValue = collectedOrders.isEmpty() ? 0.0
                : totalRevenue / collectedCount;

        Double avgRating  = reviewRepository.findAverageRatingByVendorId(vendorId);
        Long   reviewCount = reviewRepository.countByVendorId(vendorId);

        // ── Top 5 offers ──────────────────────────────────────────────────────
        Map<Long, Long> orderCountByOffer = allOrders.stream()
                .filter(r -> r.getStatus() == ReservationStatus.COLLECTED)
                .collect(Collectors.groupingBy(r -> r.getOffer().getId(), Collectors.counting()));

        Map<Long, Double> revenueByOffer = collectedOrders.stream()
                .collect(Collectors.groupingBy(r -> r.getOffer().getId(),
                        Collectors.summingDouble(Reservation::getTotalPrice)));

        List<VendorAnalyticsDTO.TopOfferDTO> topOffers = allOffers.stream()
                .sorted(Comparator.comparingLong(
                        (Offer o) -> orderCountByOffer.getOrDefault(o.getId(), 0L)).reversed())
                .limit(5)
                .map(o -> VendorAnalyticsDTO.TopOfferDTO.builder()
                        .offerId(o.getId())
                        .title(o.getTitle())
                        .imageUrl(o.getImageUrl())
                        .orderCount(orderCountByOffer.getOrDefault(o.getId(), 0L))
                        .revenue(Math.round(revenueByOffer.getOrDefault(o.getId(), 0.0) * 100.0) / 100.0)
                        .averageRating(reviewRepository.findAverageRatingByOfferId(o.getId()))
                        .reviewCount(reviewRepository.countByOfferId(o.getId()))
                        .build())
                .collect(Collectors.toList());

        // ── Revenue by day (last 30 days) ─────────────────────────────────────
        LocalDateTime thirtyDaysAgo = now.minusDays(30);
        List<VendorAnalyticsDTO.RevenueByDayDTO> revenueByDay = collectedOrders.stream()
                .filter(r -> !r.getCreatedAt().isBefore(thirtyDaysAgo))
                .collect(Collectors.groupingBy(
                        r -> r.getCreatedAt().toLocalDate().format(DAY_FMT),
                        Collectors.toList()))
                .entrySet().stream()
                .map(e -> VendorAnalyticsDTO.RevenueByDayDTO.builder()
                        .date(e.getKey())
                        .revenue(Math.round(e.getValue().stream()
                                .mapToDouble(Reservation::getTotalPrice).sum() * 100.0) / 100.0)
                        .orderCount(e.getValue().size())
                        .build())
                .sorted(Comparator.comparing(VendorAnalyticsDTO.RevenueByDayDTO::getDate))
                .collect(Collectors.toList());

        return VendorAnalyticsDTO.builder()
                .totalRevenue(Math.round(totalRevenue * 100.0) / 100.0)
                .revenueThisMonth(Math.round(revenueThisMonth * 100.0) / 100.0)
                .revenueLastMonth(Math.round(revenueLastMonth * 100.0) / 100.0)
                .revenueGrowthPercent(Math.round(growthPct * 10.0) / 10.0)
                .totalOrders(totalOrders)
                .ordersThisMonth(ordersThisMonth)
                .pendingOrders(pendingCount)
                .confirmedOrders(confirmedCount)
                .collectedOrders(collectedCount)
                .cancelledOrders(cancelledCount)
                .totalOffers(totalOffersCount)
                .activeOffers(activeOffersCount)
                .soldOutOffers(soldOutCount)
                .averageOrderValue(Math.round(avgOrderValue * 100.0) / 100.0)
                .averageRating(avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : 0.0)
                .totalReviews(reviewCount != null ? reviewCount : 0L)
                .topOffers(topOffers)
                .revenueByDay(revenueByDay)
                .build();
    }

    // ── ADMIN ─────────────────────────────────────────────────────────────────

    @Override
    public AdminAnalyticsDTO getAdminAnalytics() {
        List<User> allUsers = userRepository.findAll();
        List<Reservation> allOrders = reservationRepository.findAll();
        List<Delivery>    allDeliveries = deliveryRepository.findAll();

        LocalDateTime now          = LocalDateTime.now();
        LocalDateTime startOfMonth = now.withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);

        long totalUsers      = allUsers.size();
        long totalClients    = allUsers.stream().filter(u -> u.getRole() == Role.CLIENT).count();
        long totalVendors    = allUsers.stream().filter(u -> u.getRole() == Role.VENDOR).count();
        long totalDeliveryMen = deliveryManRepository.count();
        long newUsersMonth   = allUsers.stream()
                .filter(u -> u.getCreatedAt() != null && !u.getCreatedAt().isBefore(startOfMonth)).count();

        List<Reservation> collected = allOrders.stream()
                .filter(r -> r.getStatus() == ReservationStatus.COLLECTED)
                .collect(Collectors.toList());

        double totalRevenue     = collected.stream().mapToDouble(Reservation::getTotalPrice).sum();
        double revenueThisMonth = collected.stream()
                .filter(r -> !r.getCreatedAt().isBefore(startOfMonth))
                .mapToDouble(Reservation::getTotalPrice).sum();

        long totalOffersCount  = offerRepository.count();
        long activeOffersCount = offerRepository.findAll().stream()
                .filter(o -> o.getStatus() == OfferStatus.ACTIVE).count();

        long delivered  = allDeliveries.stream().filter(d -> d.getStatus() == DeliveryStatus.DELIVERED).count();
        long failed     = allDeliveries.stream().filter(d -> d.getStatus() == DeliveryStatus.FAILED).count();
        long totalDel   = allDeliveries.size();
        double successRate = totalDel > 0 ? (double) delivered / totalDel * 100.0 : 0.0;

        Double platformRating = reviewRepository.findAll().stream()
                .mapToInt(r -> r.getRating())
                .average().orElse(0.0);
        long totalReviews = reviewRepository.count();

        // ── Top vendors ───────────────────────────────────────────────────────
        Map<Long, List<Reservation>> byVendor = collected.stream()
                .collect(Collectors.groupingBy(r -> r.getOffer().getVendor().getId()));

        List<AdminAnalyticsDTO.TopVendorDTO> topVendors = byVendor.entrySet().stream()
                .map(e -> {
                    User vendorUser = e.getValue().get(0).getOffer().getVendor();
                    double rev = e.getValue().stream().mapToDouble(Reservation::getTotalPrice).sum();
                    Double rating = reviewRepository.findAverageRatingByVendorId(e.getKey());
                    return AdminAnalyticsDTO.TopVendorDTO.builder()
                            .vendorId(e.getKey())
                            .vendorName(vendorUser.getFullName())
                            .orderCount(e.getValue().size())
                            .revenue(Math.round(rev * 100.0) / 100.0)
                            .averageRating(rating != null ? Math.round(rating * 10.0) / 10.0 : null)
                            .build();
                })
                .sorted(Comparator.comparingDouble(AdminAnalyticsDTO.TopVendorDTO::getRevenue).reversed())
                .limit(5)
                .collect(Collectors.toList());

        return AdminAnalyticsDTO.builder()
                .totalUsers(totalUsers)
                .totalClients(totalClients)
                .totalVendors(totalVendors)
                .totalDeliveryMen(totalDeliveryMen)
                .newUsersThisMonth(newUsersMonth)
                .totalOrders(allOrders.size())
                .ordersThisMonth(allOrders.stream()
                        .filter(r -> !r.getCreatedAt().isBefore(startOfMonth)).count())
                .totalRevenue(Math.round(totalRevenue * 100.0) / 100.0)
                .revenueThisMonth(Math.round(revenueThisMonth * 100.0) / 100.0)
                .totalOffers(totalOffersCount)
                .activeOffers(activeOffersCount)
                .totalDeliveries(totalDel)
                .deliveredSuccessfully(delivered)
                .failedDeliveries(failed)
                .deliverySuccessRate(Math.round(successRate * 10.0) / 10.0)
                .platformAverageRating(Math.round(platformRating * 10.0) / 10.0)
                .totalReviews(totalReviews)
                .topVendors(topVendors)
                .build();
    }
}
