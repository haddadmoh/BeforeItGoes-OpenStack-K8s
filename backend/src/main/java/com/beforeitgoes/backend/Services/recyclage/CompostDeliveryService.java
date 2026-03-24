package com.beforeitgoes.backend.Services.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;

import java.util.List;

public interface CompostDeliveryService {
    CompostDelivery deliverCompost(Long wasteLotId,
                                   String farmerName,
                                   String farmerPhone,
                                   Double quantity);
    List<CompostDelivery> getDeliveriesByFarmerName(String farmerName);
}

