package com.beforeitgoes.backend.Repositories.repositoriesMarketPlace;

import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryMan;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.DeliveryManStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DeliveryManRepository extends JpaRepository<DeliveryMan, Long> {

    boolean existsByPhone(String phone);

    /**
     * Eligible drivers: AVAILABLE status + GPS present.
     * Replaces the old available=true-only query.
     */
    @Query("""
            SELECT d FROM DeliveryMan d
            LEFT JOIN FETCH d.zone
            WHERE d.available      = true
              AND d.onlineStatus   = 'AVAILABLE'
              AND d.latitude       IS NOT NULL
              AND d.longitude      IS NOT NULL
            """)
    List<DeliveryMan> findEligibleDrivers();

    /** Legacy alias — kept for backward compat with simulation code */
    @Query("""
            SELECT d FROM DeliveryMan d
            WHERE d.latitude  IS NOT NULL
              AND d.longitude IS NOT NULL
              AND d.available = true
            """)
    List<DeliveryMan> findAvailableWithGps();

    List<DeliveryMan> findByOnlineStatus(DeliveryManStatus status);

    @Query("""
            SELECT d FROM DeliveryMan d
            WHERE d.onlineStatus IN ('AVAILABLE', 'ON_DELIVERY')
            """)
    List<DeliveryMan> findOnlineDrivers();

    @Query("SELECT COUNT(d) FROM DeliveryMan d WHERE d.onlineStatus = 'AVAILABLE' AND d.available = true")
    long countAvailableDrivers();
}
