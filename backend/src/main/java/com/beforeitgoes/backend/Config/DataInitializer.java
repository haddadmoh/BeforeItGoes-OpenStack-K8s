package com.beforeitgoes.backend.Config;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryMan;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryZone;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryManRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.DeliveryZoneRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Seeds delivery zones and drivers on first startup.
 * DeliveryMan is NOT a User — no authentication required.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final DeliveryManRepository  deliveryManRepository;
    private final DeliveryZoneRepository deliveryZoneRepository;
    private final JdbcTemplate           jdbcTemplate;

    @Override
    public void run(String... args) {
        migrateDeliveryStatusColumn();
        initZones();
        initDeliveryMen();
    }

    private void migrateDeliveryStatusColumn() {
        try {
            jdbcTemplate.execute(
                "ALTER TABLE deliveries MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED'"
            );
            log.info("deliveries.status column migrated to VARCHAR(30)");
        } catch (Exception e) {
            log.debug("deliveries.status column migration skipped: {}", e.getMessage());
        }
    }

    private void initZones() {
        // [name, centerLat, centerLng, radiusKm, baseFee, perKmRate]
        Object[][] zones = {
            { "Tunis Centre",  36.8190, 10.1658, 10.0, 2.0, 0.50 },
            { "Ariana",        36.8652, 10.1647,  8.0, 1.5, 0.40 },
            { "Ben Arous",     36.7533, 10.2283,  8.0, 1.5, 0.40 },
            { "La Marsa",      36.8777, 10.3247,  7.0, 2.5, 0.60 },
        };

        for (Object[] z : zones) {
            String name = (String) z[0];
            if (deliveryZoneRepository.existsByName(name)) continue;

            DeliveryZone zone = DeliveryZone.builder()
                    .name(name)
                    .centerLat((Double) z[1])
                    .centerLng((Double) z[2])
                    .radiusKm((Double) z[3])
                    .active(true)
                    .baseDeliveryFee((Double) z[4])
                    .perKmRate((Double) z[5])
                    .build();
            deliveryZoneRepository.save(zone);
            log.info("DeliveryZone created: {} (r={}km, base={}TND)", name, z[3], z[4]);
        }
    }

    private void initDeliveryMen() {
        // [fullName, phone, lat, lng, zoneName]
        Object[][] drivers = {
            { "Ali Ben Salah",   "+21620000001", 36.8652, 10.1647, "Ariana"       },
            { "Mariem Trabelsi", "+21620000002", 36.7533, 10.2283, "Ben Arous"    },
            { "Karim Mejri",     "+21620000003", 36.8777, 10.3247, "La Marsa"     },
        };

        for (Object[] data : drivers) {
            String phone = (String) data[1];
            if (deliveryManRepository.existsByPhone(phone)) continue;

            String zoneName = (String) data[4];
            DeliveryZone zone = deliveryZoneRepository.findByActiveTrue().stream()
                    .filter(z -> z.getName().equals(zoneName))
                    .findFirst()
                    .orElse(null);

            DeliveryMan driver = DeliveryMan.builder()
                    .fullName((String) data[0])
                    .phone(phone)
                    .latitude((Double) data[2])
                    .longitude((Double) data[3])
                    .zone(zone)
                    .build();
            deliveryManRepository.save(driver);
            log.info("DeliveryMan created: {} @ [{}, {}] zone={}", data[0], data[2], data[3], zoneName);
        }
    }
}
