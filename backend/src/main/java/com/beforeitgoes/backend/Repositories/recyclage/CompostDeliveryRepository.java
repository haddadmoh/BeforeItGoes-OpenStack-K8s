package com.beforeitgoes.backend.Repositories.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CompostDeliveryRepository extends JpaRepository<CompostDelivery, Long> {
    List<CompostDelivery> findByFarmerName(String farmerName);
    List<CompostDelivery> findByWasteLotId(Long wasteLotId);
}