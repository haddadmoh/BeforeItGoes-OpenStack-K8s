package com.beforeitgoes.backend.Controllers.recyclage;

import com.beforeitgoes.backend.Entities.recyclage.CompostDelivery;
import com.beforeitgoes.backend.Services.recyclage.CompostDeliveryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/deliveries")
@RequiredArgsConstructor
public class CompostDeliveryController {

    private final CompostDeliveryService compostDeliveryService;

    @PostMapping
    public CompostDelivery deliverCompost(
            @RequestParam Long wasteLotId,
            @RequestParam String farmerName,
            @RequestParam String farmerPhone,
            @RequestParam Double quantity) {

        return compostDeliveryService.deliverCompost(
                wasteLotId,
                farmerName,
                farmerPhone,
                quantity
        );
    }
    @GetMapping("/farmer")
    public List<CompostDelivery> getDeliveriesByFarmerName(@RequestParam String farmerName) {
        return compostDeliveryService.getDeliveriesByFarmerName(farmerName);
    }
}