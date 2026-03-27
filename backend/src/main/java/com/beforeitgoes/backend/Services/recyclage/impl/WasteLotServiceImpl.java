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
    public WasteLot updateWasteLot(Long id, WasteLot updated, Long vendorId) {
        WasteLot existing = wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        // 🔐 sécurité : appartient au vendor
        if (!existing.getVendor().getId().equals(vendorId)) {
            throw new RuntimeException("Unauthorized");
        }

        // 🚫 règle métier
        if (existing.getStatus() != WasteLotStatus.DECLARED &&
                existing.getStatus() != WasteLotStatus.ASSIGNED) {
            throw new RuntimeException("Cannot modify this waste lot at this stage");
        }

        existing.setWasteType(updated.getWasteType());
        existing.setQuantity(updated.getQuantity());
        existing.setDescription(updated.getDescription());

        return wasteLotRepository.save(existing);
    }

    @Override
    public void deleteWasteLotByVendor(Long id, Long vendorId) {
        WasteLot existing = wasteLotRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Waste lot not found"));

        // 🔐 sécurité
        if (!existing.getVendor().getId().equals(vendorId)) {
            throw new RuntimeException("Unauthorized");
        }

        // 🚫 règle métier
        if (existing.getStatus() != WasteLotStatus.DECLARED &&
                existing.getStatus() != WasteLotStatus.ASSIGNED) {
            throw new RuntimeException("Cannot delete this waste lot");
        }

        wasteLotRepository.delete(existing);
    }

    @Override
    public List<WasteLot> getWasteLotsByRecyclePartner(Long recyclePartnerId) {
        return wasteLotRepository.findByRecyclePartnerId(recyclePartnerId);
    }

    @Override
    public List<WasteLot> getProcessableWasteLotsByRecyclePartner(Long recyclePartnerId) {
        return wasteLotRepository.findByRecyclePartnerIdAndStatusIn(
                recyclePartnerId,
                List.of(
                        WasteLotStatus.COLLECTED,
                        WasteLotStatus.PROCESSING,
                        WasteLotStatus.RECYCLED
                )
        );
    }
}