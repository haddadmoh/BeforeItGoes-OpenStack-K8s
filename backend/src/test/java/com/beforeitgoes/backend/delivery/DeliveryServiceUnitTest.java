package com.beforeitgoes.backend.delivery;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.*;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ResourceNotFoundException;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.*;
import com.beforeitgoes.backend.Services.servicesMarketPlace.DeliverySimulationService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.NotificationService;
import com.beforeitgoes.backend.Services.servicesMarketPlace.impl.DeliveryServiceImpl;
import com.beforeitgoes.backend.dto.dtoMarketPlace.DeliveryResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeliveryServiceUnitTest {

    @Mock private DeliveryRepository      deliveryRepository;
    @Mock private DeliveryManRepository   deliveryManRepository;
    @Mock private DeliveryZoneRepository  deliveryZoneRepository;
    @Mock private ReservationRepository   reservationRepository;
    @Mock private SimpMessagingTemplate   messagingTemplate;
    @Mock private DeliverySimulationService simulationService;
    @Mock private NotificationService     notificationService;

    @InjectMocks
    private DeliveryServiceImpl service;

    // ── Helpers ──────────────────────────────────────────────────────────────

    private DeliveryMan makeDriver(Long id, String name, double lat, double lng) {
        return DeliveryMan.builder()
                .id(id).fullName(name).latitude(lat).longitude(lng)
                .rating(4.0).available(true).build();
    }

    private User makeVendor(double lat, double lng) {
        User v = new User();
        v.setId(99L); v.setFullName("Vendor"); v.setEmail("vendor@test.com");
        v.setLatitude(lat); v.setLongitude(lng);
        return v;
    }

    private User makeClient() {
        User c = new User();
        c.setId(1L); c.setFullName("Client"); c.setEmail("client@test.com");
        return c;
    }

    private Reservation makeReservation(Long id, ReservationStatus status, User vendor) {
        Offer offer = new Offer();
        offer.setId(10L); offer.setVendor(vendor); offer.setTitle("Test Offer");
        offer.setPreparationTimeMinutes(15);
        Reservation r = new Reservation();
        r.setId(id); r.setStatus(status); r.setOffer(offer); r.setUser(makeClient());
        return r;
    }

    // ════════════════════════════════════════════════════════════════════════
    // selectBestDriver
    // ════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("selectBestDriver()")
    class SelectBestDriver {

        @Test
        @DisplayName("Selects the closest driver when ratings are equal")
        void selects_nearest_driver() {
            double refLat = 36.8190, refLng = 10.1658;
            DeliveryMan far    = makeDriver(1L, "Sfax",   34.74, 10.76);
            DeliveryMan mid    = makeDriver(2L, "Sousse", 35.83, 10.64);
            DeliveryMan near   = makeDriver(3L, "Ariana", 36.86, 10.19);

            when(deliveryManRepository.findAvailableWithGps())
                    .thenReturn(List.of(far, mid, near));
            when(deliveryRepository.countActivesForLivreur(anyLong())).thenReturn(0L);

            Optional<DeliveryMan> result = service.selectBestDriver(refLat, refLng);

            assertThat(result).isPresent();
            assertThat(result.get().getId()).isEqualTo(3L);
        }

        @Test
        @DisplayName("Returns empty when no drivers available")
        void empty_when_no_drivers() {
            when(deliveryManRepository.findAvailableWithGps()).thenReturn(List.of());

            assertThat(service.selectBestDriver(36.8, 10.1)).isEmpty();
        }

        @Test
        @DisplayName("Excludes specified driver IDs")
        void excludes_specified_drivers() {
            DeliveryMan d1 = makeDriver(1L, "Ali",   36.82, 10.17);
            DeliveryMan d2 = makeDriver(2L, "Mariem", 36.80, 10.16);

            when(deliveryManRepository.findAvailableWithGps()).thenReturn(List.of(d1, d2));
            when(deliveryRepository.countActivesForLivreur(2L)).thenReturn(0L);

            Optional<DeliveryMan> result = service.selectBestDriver(36.81, 10.17, 1L);

            assertThat(result).isPresent();
            assertThat(result.get().getId()).isEqualTo(2L);
        }
    }

    // ════════════════════════════════════════════════════════════════════════
    // assignerAutomatiquement
    // ════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("assignerAutomatiquement()")
    class AssignerAutomatiquement {

        private User        vendor;
        private Reservation reservation;

        @BeforeEach
        void setUp() {
            vendor      = makeVendor(36.82, 10.17);
            reservation = makeReservation(1L, ReservationStatus.CONFIRMED, vendor);
        }

        @Test
        @DisplayName("Creates a delivery with the best-scored driver")
        void creates_delivery_with_best_driver() {
            DeliveryMan driver = makeDriver(5L, "Mohamed", 36.86, 10.19);

            when(reservationRepository.findById(1L)).thenReturn(Optional.of(reservation));
            when(deliveryRepository.existsByReservationId(1L)).thenReturn(false);
            when(deliveryManRepository.findAvailableWithGps()).thenReturn(List.of(driver));
            when(deliveryRepository.countActivesForLivreur(5L)).thenReturn(0L);
            when(deliveryZoneRepository.findByActiveTrue()).thenReturn(List.of());
            when(deliveryRepository.save(any(Delivery.class))).thenAnswer(inv -> {
                Delivery d = inv.getArgument(0);
                d.setId(100L);
                return d;
            });

            DeliveryResponseDTO result = service.assignerAutomatiquement(1L);

            assertThat(result.getLivreurId()).isEqualTo(5L);
            assertThat(result.getDistanceKm()).isGreaterThan(0.0);
            assertThat(result.getStatus()).isEqualTo(DeliveryStatus.ASSIGNED);
            assertThat(result.getDeliveryFee()).isGreaterThan(0.0);
            verify(deliveryRepository).save(any(Delivery.class));
        }

        @Test
        @DisplayName("Throws IllegalStateException when reservation not CONFIRMED")
        void throws_when_not_confirmed() {
            reservation.setStatus(ReservationStatus.PENDING);
            when(reservationRepository.findById(1L)).thenReturn(Optional.of(reservation));

            assertThatThrownBy(() -> service.assignerAutomatiquement(1L))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("CONFIRMED");
        }

        @Test
        @DisplayName("Throws IllegalStateException when delivery already exists")
        void throws_when_already_assigned() {
            when(reservationRepository.findById(1L)).thenReturn(Optional.of(reservation));
            when(deliveryRepository.existsByReservationId(1L)).thenReturn(true);

            assertThatThrownBy(() -> service.assignerAutomatiquement(1L))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("delivery already exists");
        }

        @Test
        @DisplayName("Throws IllegalStateException when no drivers available")
        void throws_when_no_drivers() {
            when(reservationRepository.findById(1L)).thenReturn(Optional.of(reservation));
            when(deliveryRepository.existsByReservationId(1L)).thenReturn(false);
            when(deliveryManRepository.findAvailableWithGps()).thenReturn(List.of());
            when(deliveryZoneRepository.findByActiveTrue()).thenReturn(List.of());

            assertThatThrownBy(() -> service.assignerAutomatiquement(1L))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("No available drivers");
        }

        @Test
        @DisplayName("Throws ResourceNotFoundException when reservation not found")
        void throws_when_reservation_not_found() {
            when(reservationRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.assignerAutomatiquement(99L))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ════════════════════════════════════════════════════════════════════════
    // mettreAJourPosition
    // ════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("mettreAJourPosition()")
    class MettreAJourPosition {

        @Test
        @DisplayName("Saves new GPS coordinates and broadcasts on /topic/tracking/{id}")
        void saves_and_broadcasts() {
            DeliveryMan driver = makeDriver(5L, "Ahmed", 36.8, 10.1);
            Reservation res = makeReservation(1L, ReservationStatus.CONFIRMED, makeVendor(36.82, 10.17));
            Delivery delivery = Delivery.builder()
                    .id(10L).livreur(driver).reservation(res)
                    .status(DeliveryStatus.ON_THE_WAY)
                    .initialDistanceKm(5.0)
                    .build();

            when(deliveryManRepository.findById(5L)).thenReturn(Optional.of(driver));
            when(deliveryManRepository.save(any())).thenReturn(driver);
            when(deliveryRepository.findActivesForLivreur(5L)).thenReturn(List.of(delivery));

            service.mettreAJourPosition(5L, 36.85, 10.20);

            assertThat(driver.getLatitude()).isEqualTo(36.85);
            assertThat(driver.getLongitude()).isEqualTo(10.20);
            verify(messagingTemplate).convertAndSend(
                    eq("/topic/tracking/10"), any(Object.class));
        }

        @Test
        @DisplayName("Throws ResourceNotFoundException when driver not found")
        void throws_when_driver_not_found() {
            when(deliveryManRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.mettreAJourPosition(99L, 36.8, 10.1))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ════════════════════════════════════════════════════════════════════════
    // rateDelivery
    // ════════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("rateDelivery()")
    class RateDelivery {

        @Test
        @DisplayName("Stores rating and updates driver average")
        void stores_rating_and_updates_driver() {
            DeliveryMan driver = makeDriver(5L, "Ahmed", 36.8, 10.1);
            Reservation res = makeReservation(1L, ReservationStatus.CONFIRMED, makeVendor(36.82, 10.17));
            Delivery delivery = Delivery.builder()
                    .id(10L).livreur(driver).reservation(res)
                    .status(DeliveryStatus.DELIVERED)
                    .initialDistanceKm(3.0)
                    .build();

            when(deliveryRepository.findById(10L)).thenReturn(Optional.of(delivery));
            when(deliveryRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
            when(deliveryRepository.findRatedDeliveriesForDriver(5L))
                    .thenReturn(List.of(delivery));

            DeliveryResponseDTO result = service.rateDelivery(10L, 5, "Excellent!");

            assertThat(result.getClientRating()).isEqualTo(5);
            assertThat(result.getClientRatingComment()).isEqualTo("Excellent!");
            verify(deliveryManRepository).save(driver);
        }

        @Test
        @DisplayName("Throws when delivery is not DELIVERED")
        void throws_when_not_delivered() {
            DeliveryMan driver = makeDriver(5L, "Ahmed", 36.8, 10.1);
            Reservation res = makeReservation(1L, ReservationStatus.CONFIRMED, makeVendor(36.82, 10.17));
            Delivery delivery = Delivery.builder()
                    .id(10L).livreur(driver).reservation(res)
                    .status(DeliveryStatus.ON_THE_WAY)
                    .build();

            when(deliveryRepository.findById(10L)).thenReturn(Optional.of(delivery));

            assertThatThrownBy(() -> service.rateDelivery(10L, 4, ""))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("DELIVERED");
        }

        @Test
        @DisplayName("Throws when score is out of 1-5 range")
        void throws_when_invalid_score() {
            assertThatThrownBy(() -> service.rateDelivery(10L, 6, ""))
                    .isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> service.rateDelivery(10L, 0, ""))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }
}
