package com.beforeitgoes.backend.Services.recyclage.impl;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.recyclage.WasteLot;
import com.beforeitgoes.backend.Entities.recyclage.WasteLotStatus;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.recyclage.WasteLotRepository;
import com.beforeitgoes.backend.Services.recyclage.WasteLotService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WasteLotServiceImpl implements WasteLotService {

    private final WasteLotRepository wasteLotRepository;
    private final UserRepository userRepository;

    @Override
    public WasteLot createWasteLot(WasteLot wasteLot, Long vendorId) {
        User vendor = userRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found"));

        wasteLot.setVendor(vendor);
        wasteLot.setStatus(WasteLotStatus.DECLARED);

        return wasteLotRepository.save(wasteLot);
    }

    @Override
    public WasteLot assignRecyclePartner(Long wasteLotId, Long partnerId) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new RuntimeException("Recycle partner not found"));

        wasteLot.setRecyclePartner(partner);
        wasteLot.setStatus(WasteLotStatus.ASSIGNED);

        return wasteLotRepository.save(wasteLot);
    }

    @Override
    public WasteLot updateWasteLotStatus(Long wasteLotId, WasteLotStatus status) {
        WasteLot wasteLot = wasteLotRepository.findById(wasteLotId)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        wasteLot.setStatus(status);
        return wasteLotRepository.save(wasteLot);
    }

    @Override
    public List<WasteLot> getAllWasteLots() {
        return wasteLotRepository.findAll();
    }

    @Override
    public WasteLot getWasteLotById(Long id) {
        return wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));
    }

    @Override
    public List<WasteLot> getWasteLotsByVendor(Long vendorId) {
        return wasteLotRepository.findByVendorId(vendorId);
    }

    @Override
    public List<WasteLot> getWasteLotsByStatus(WasteLotStatus status) {
        return wasteLotRepository.findByStatus(status);
    }

    @Override
    public void deleteWasteLot(Long id) {
        WasteLot wasteLot = wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        WasteLotStatus status = wasteLot.getStatus();

        if (status != WasteLotStatus.DECLARED && status != WasteLotStatus.ASSIGNED) {
            throw new RuntimeException(
                    "Cannot delete waste lot. Current status is: " + status +
                            ". Only DECLARED or ASSIGNED are allowed."
            );
        }

        wasteLotRepository.delete(wasteLot);
    }
}