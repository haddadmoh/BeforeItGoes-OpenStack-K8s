package com.beforeitgoes.backend.Repositories.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompostDeliveryRepository extends JpaRepository<CompostDelivery, Long> {
    List<CompostDelivery> findByFarmerName(String farmerName);
    List<CompostDelivery> findByWasteLotId(Long wasteLotId);
    Optional<CompostDelivery> findTopByWasteLotIdOrderByDeliveredAtDesc(Long wasteLotId);
}