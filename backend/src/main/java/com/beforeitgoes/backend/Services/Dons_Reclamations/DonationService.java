package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Donation;
import java.util.List;

public interface DonationService {
    Donation create(Donation donation, Long vendorId, Long offerId);
    List<Donation> getAll();
    Donation getById(Long id);
    Donation update(Long id, Donation donation);
    void delete(Long id);
}