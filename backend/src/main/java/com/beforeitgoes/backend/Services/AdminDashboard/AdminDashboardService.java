package com.beforeitgoes.backend.Services.AdminDashboard;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.Abonnement.Subscription;
import com.beforeitgoes.backend.Entities.Abonnement.SubscriptionStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.DonationStatus;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import com.beforeitgoes.backend.Entities.Events.Event;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Reservation;
import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.Abonnement.SubscriptionRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.AssociationRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.beforeitgoes.backend.Repositories.Events.EventRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.ReservationRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CollectionRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CompostDeliveryRepository;
import com.beforeitgoes.backend.Repositories.recyclage.RecyclingRecordRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.dto.dashboard.ChartSliceDto;
import com.beforeitgoes.backend.dto.dashboard.DashboardChartsDto;
import com.beforeitgoes.backend.dto.dashboard.DashboardKpisDto;
import com.beforeitgoes.backend.dto.dashboard.DashboardOverviewDto;
import com.beforeitgoes.backend.dto.dashboard.MonthlyPointDto;
import com.beforeitgoes.backend.dto.dashboard.RankingItemDto;
import com.beforeitgoes.backend.dto.dashboard.RecentActivityDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AdminDashboardService {
    private static final DateTimeFormatter MONTH_LABEL_FORMAT = DateTimeFormatter.ofPattern("MMM yyyy");

    private final UserRepository userRepository;
    private final OfferRepository offerRepository;
    private final ReservationRepository reservationRepository;
    private final DonationRepository donationRepository;
    private final AssociationRepository associationRepository;
    private final ReclamationRepository reclamationRepository;
    private final WasteLotRepository wasteLotRepository;
    private final CollectionRepository collectionRepository;
    private final RecyclingRecordRepository recyclingRecordRepository;
    private final CompostDeliveryRepository compostDeliveryRepository;
    private final EventRepository eventRepository;
    private final SubscriptionRepository subscriptionRepository;

    public AdminDashboardService(
            UserRepository userRepository,
            OfferRepository offerRepository,
            ReservationRepository reservationRepository,
            DonationRepository donationRepository,
            AssociationRepository associationRepository,
            ReclamationRepository reclamationRepository,
            WasteLotRepository wasteLotRepository,
            CollectionRepository collectionRepository,
            RecyclingRecordRepository recyclingRecordRepository,
            CompostDeliveryRepository compostDeliveryRepository,
            EventRepository eventRepository,
            SubscriptionRepository subscriptionRepository
    ) {
        this.userRepository = userRepository;
        this.offerRepository = offerRepository;
        this.reservationRepository = reservationRepository;
        this.donationRepository = donationRepository;
        this.associationRepository = associationRepository;
        this.reclamationRepository = reclamationRepository;
        this.wasteLotRepository = wasteLotRepository;
        this.collectionRepository = collectionRepository;
        this.recyclingRecordRepository = recyclingRecordRepository;
        this.compostDeliveryRepository = compostDeliveryRepository;
        this.eventRepository = eventRepository;
        this.subscriptionRepository = subscriptionRepository;
    }

    @Transactional(readOnly = true)
    public DashboardOverviewDto getOverview() {
        List<User> users = userRepository.findAll();
        List<Offer> offers = offerRepository.findAll();
        List<Reservation> reservations = reservationRepository.findAll();
        List<Donation> donations = donationRepository.findAll();
        List<Reclamation> reclamations = reclamationRepository.findAll();
        List<WasteLot> wasteLots = wasteLotRepository.findAll();
        List<com.beforeitgoes.backend.Entities.recyclage.Collection> collections = collectionRepository.findAll();
        List<CompostDelivery> compostDeliveries = compostDeliveryRepository.findAll();
        List<Event> events = eventRepository.findAll();
        List<Subscription> subscriptions = subscriptionRepository.findAll();

        DashboardKpisDto kpis = new DashboardKpisDto(
                users.size(),
                countUsersByRole(users, Role.VENDOR),
                countUsersByRole(users, Role.CLIENT),
                countUsersByRole(users, Role.RECYCLE_PARTNER),
                offers.stream().filter(offer -> "ACTIVE".equals(enumName(offer.getStatus()))).count(),
                reservations.size(),
                donations.size(),
                donations.stream().filter(donation -> donation.getStatus() == DonationStatus.EN_ATTENTE).count(),
                donations.stream().filter(donation -> donation.getStatus() == DonationStatus.LIVREE).count(),
                associationRepository.count(),
                reclamations.stream().filter(this::isOpenReclamation).count(),
                reclamations.stream().filter(reclamation -> reclamation.getStatus() == ReclamationStatus.RESOLUE).count(),
                wasteLots.size(),
                wasteLots.stream().filter(wasteLot -> wasteLot.getStatus() == WasteLotStatus.RECYCLED).count(),
                collections.size(),
                events.size(),
                subscriptions.stream().filter(subscription -> subscription.getStatus() == SubscriptionStatus.ACTIVE).count(),
                round(sumWasteLots(wasteLots, WasteLot::getEstimatedCo2SavedKg)),
                round(sumCompostProduced(wasteLots, compostDeliveries))
        );

        DashboardChartsDto charts = new DashboardChartsDto(
                enumSlices(users, User::getRole, Role.values()),
                enumSlices(offers, Offer::getStatus),
                enumSlices(donations, Donation::getStatus, DonationStatus.values()),
                enumSlices(reclamations, Reclamation::getStatus, ReclamationStatus.values()),
                enumSlices(wasteLots, WasteLot::getStatus, WasteLotStatus.values()),
                monthlySeries(reservations, Reservation::getCreatedAt),
                monthlySeries(donations, Donation::getCreatedAt),
                monthlySeries(reclamations, Reclamation::getCreatedAt),
                monthlySeries(wasteLots, WasteLot::getCreatedAt),
                monthlyActivity(reservations, donations, reclamations, wasteLots),
                topVendorsByOffers(offers),
                topAssociationsByDonations(donations)
        );

        return new DashboardOverviewDto(kpis, charts, recentActivity(offers, donations, reclamations, wasteLots, events), health(kpis), LocalDateTime.now());
    }

    private long countUsersByRole(List<User> users, Role role) {
        return users.stream().filter(user -> user.getRole() == role).count();
    }

    private boolean isOpenReclamation(Reclamation reclamation) {
        return reclamation.getStatus() == ReclamationStatus.OUVERTE || reclamation.getStatus() == ReclamationStatus.EN_COURS;
    }

    private double sumWasteLots(List<WasteLot> wasteLots, Function<WasteLot, Double> valueExtractor) {
        return wasteLots.stream().map(valueExtractor).filter(Objects::nonNull).mapToDouble(Double::doubleValue).sum();
    }

    private double sumCompostProduced(List<WasteLot> wasteLots, List<CompostDelivery> compostDeliveries) {
        double producedOnLots = sumWasteLots(wasteLots, WasteLot::getCompostProduced);
        double delivered = compostDeliveries.stream()
                .map(CompostDelivery::getQuantityDelivered)
                .filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue)
                .sum();
        return producedOnLots + delivered;
    }

    private <T, E extends Enum<E>> List<ChartSliceDto> enumSlices(List<T> items, Function<T, E> extractor, E[] allValues) {
        Map<E, Long> counts = new EnumMap<>(allValues[0].getDeclaringClass());
        for (E value : allValues) {
            counts.put(value, 0L);
        }
        items.stream()
                .map(extractor)
                .filter(Objects::nonNull)
                .forEach(value -> counts.merge(value, 1L, Long::sum));
        return counts.entrySet().stream()
                .map(entry -> new ChartSliceDto(entry.getKey().name(), entry.getValue()))
                .toList();
    }

    private <T, E extends Enum<E>> List<ChartSliceDto> enumSlices(List<T> items, Function<T, E> extractor) {
        return items.stream()
                .map(extractor)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(Enum::name, LinkedHashMap::new, Collectors.counting()))
                .entrySet().stream()
                .map(entry -> new ChartSliceDto(entry.getKey(), entry.getValue()))
                .toList();
    }

    private <T> List<MonthlyPointDto> monthlySeries(List<T> items, Function<T, LocalDateTime> dateExtractor) {
        Map<YearMonth, Long> counts = items.stream()
                .map(dateExtractor)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(YearMonth::from, Collectors.counting()));
        return normalizedMonthlySeries(counts);
    }

    private List<MonthlyPointDto> monthlyActivity(
            List<Reservation> reservations,
            List<Donation> donations,
            List<Reclamation> reclamations,
            List<WasteLot> wasteLots
    ) {
        Map<YearMonth, Long> counts = new LinkedHashMap<>();
        addMonthlyCounts(counts, reservations, Reservation::getCreatedAt);
        addMonthlyCounts(counts, donations, Donation::getCreatedAt);
        addMonthlyCounts(counts, reclamations, Reclamation::getCreatedAt);
        addMonthlyCounts(counts, wasteLots, WasteLot::getCreatedAt);
        return normalizedMonthlySeries(counts);
    }

    private <T> void addMonthlyCounts(Map<YearMonth, Long> counts, List<T> items, Function<T, LocalDateTime> dateExtractor) {
        items.stream()
                .map(dateExtractor)
                .filter(Objects::nonNull)
                .map(YearMonth::from)
                .forEach(month -> counts.merge(month, 1L, Long::sum));
    }

    private List<MonthlyPointDto> normalizedMonthlySeries(Map<YearMonth, Long> counts) {
        YearMonth current = YearMonth.now();
        List<MonthlyPointDto> points = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth month = current.minusMonths(i);
            points.add(new MonthlyPointDto(month.format(MONTH_LABEL_FORMAT), counts.getOrDefault(month, 0L)));
        }
        return points;
    }

    private List<RankingItemDto> topVendorsByOffers(List<Offer> offers) {
        return offers.stream()
                .filter(offer -> offer.getVendor() != null)
                .collect(Collectors.groupingBy(offer -> offer.getVendor().getId(), Collectors.toList()))
                .values().stream()
                .map(vendorOffers -> {
                    User vendor = vendorOffers.get(0).getVendor();
                    return new RankingItemDto(vendor.getFullName(), vendor.getEmail(), vendorOffers.size());
                })
                .sorted(Comparator.comparingLong(RankingItemDto::value).reversed())
                .limit(5)
                .toList();
    }

    private List<RankingItemDto> topAssociationsByDonations(List<Donation> donations) {
        return donations.stream()
                .filter(donation -> donation.getAssociation() != null)
                .collect(Collectors.groupingBy(donation -> donation.getAssociation().getId(), Collectors.toList()))
                .values().stream()
                .map(associationDonations -> {
                    var association = associationDonations.get(0).getAssociation();
                    return new RankingItemDto(association.getName(), association.getDomain(), associationDonations.size());
                })
                .sorted(Comparator.comparingLong(RankingItemDto::value).reversed())
                .limit(5)
                .toList();
    }

    private List<RecentActivityDto> recentActivity(
            List<Offer> offers,
            List<Donation> donations,
            List<Reclamation> reclamations,
            List<WasteLot> wasteLots,
            List<Event> events
    ) {
        List<ActivityCandidate> candidates = new ArrayList<>();
        offers.forEach(offer -> candidates.add(new ActivityCandidate(
                offer.getCreatedAt(),
                new RecentActivityDto("Marketplace", safeTitle(offer.getTitle(), "New offer"), "Status: " + enumName(offer.getStatus()), isoDate(offer.getCreatedAt()), "/admin/offers")
        )));
        donations.forEach(donation -> candidates.add(new ActivityCandidate(
                donation.getCreatedAt(),
                new RecentActivityDto("Donation", "Donation #" + donation.getId(), "Status: " + enumName(donation.getStatus()), isoDate(donation.getCreatedAt()), "/admin/donations")
        )));
        reclamations.forEach(reclamation -> candidates.add(new ActivityCandidate(
                reclamation.getCreatedAt(),
                new RecentActivityDto("Reclamation", safeTitle(reclamation.getSujet(), "Reclamation #" + reclamation.getId()), "Priority: " + enumName(reclamation.getPriority()), isoDate(reclamation.getCreatedAt()), "/admin/reclamations/" + reclamation.getId())
        )));
        wasteLots.forEach(wasteLot -> candidates.add(new ActivityCandidate(
                wasteLot.getCreatedAt(),
                new RecentActivityDto("Recycling", "Waste lot #" + wasteLot.getId(), "Status: " + enumName(wasteLot.getStatus()), isoDate(wasteLot.getCreatedAt()), "/admin/recycling/waste-management")
        )));
        events.forEach(event -> candidates.add(new ActivityCandidate(
                event.getCreatedAt(),
                new RecentActivityDto("Event", safeTitle(event.getTitle(), "Event #" + event.getId()), "Status: " + enumName(event.getStatus()), isoDate(event.getCreatedAt()), "/admin/events")
        )));

        return candidates.stream()
                .filter(candidate -> candidate.date() != null)
                .sorted(Comparator.comparing(ActivityCandidate::date).reversed())
                .limit(8)
                .map(ActivityCandidate::activity)
                .toList();
    }

    private Map<String, String> health(DashboardKpisDto kpis) {
        return Map.of(
                "marketplace", kpis.activeOffers() > 0 || kpis.totalReservations() > 0 ? "OK" : "EMPTY",
                "donations", kpis.totalDonations() > 0 ? "OK" : "EMPTY",
                "reclamations", kpis.openReclamations() > 0 ? "ATTENTION" : "OK",
                "recycling", kpis.wasteLots() > 0 || kpis.collections() > 0 ? "OK" : "EMPTY",
                "events", kpis.events() > 0 ? "OK" : "EMPTY"
        );
    }

    private String enumName(Enum<?> value) {
        return value == null ? "UNKNOWN" : value.name();
    }

    private String safeTitle(String title, String fallback) {
        return title == null || title.isBlank() ? fallback : title;
    }

    private String isoDate(LocalDateTime date) {
        return date == null ? null : date.toString();
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private record ActivityCandidate(LocalDateTime date, RecentActivityDto activity) {
    }
}
