package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.recyclage.CompostDeliveryRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.CompostDeliveryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CompostDeliveryServiceImpl implements CompostDeliveryService {

    private final CompostDeliveryRepository compostDeliveryRepository;
    private final WasteLotRepository wasteLotRepository;
    private final UserRepository userRepository;

    @Override
    public CompostDelivery deliverCompost(Long wasteLotId,
                                          String farmerName,
                                          String farmerPhone,
                                          Double quantity) {

        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        if (wasteLot.getStatus() != WasteLotStatus.RECYCLED) {
            throw new RuntimeException("Waste lot must be RECYCLED before delivery");
        }

        CompostDelivery delivery = CompostDelivery.builder()
                .wasteLot(wasteLot)
                .farmerName(farmerName)
                .farmerPhone(farmerPhone)
                .quantityDelivered(quantity)
                .build();

        wasteLot.setStatus(WasteLotStatus.DELIVERED);
        wasteLotRepository.save(wasteLot);

        return compostDeliveryRepository.save(delivery);
    }

    @Override
    public List<CompostDelivery> getDeliveriesByFarmerName(String farmerName) {
        return compostDeliveryRepository.findByFarmerName(farmerName);
    }
}