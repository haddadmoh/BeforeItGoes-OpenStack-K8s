package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ReclamationServiceImpl implements ReclamationService {

    private final ReclamationRepository repo;
    private final UserRepository userRepository;
    private final OfferRepository offerRepository;

    @Override
    public Reclamation create(Reclamation reclamation, Long clientId, Long offerId) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("User not found: " + clientId));

        if (client.getRole() != Role.CLIENT) {
            throw new RuntimeException("User is not a CLIENT");
        }

        Offer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new RuntimeException("Offer not found: " + offerId));

        reclamation.setClient(client);
        reclamation.setOffer(offer);
        return repo.save(reclamation);
    }

    @Override
    public Page<Reclamation> search(Long clientId, String search, Pageable pageable) {
        return repo.searchReclamations(clientId, search, pageable);
    }
    @Override
    public Page<Reclamation> getAllByClientId(Long clientId, Pageable pageable) {
        return repo.findByClient_Id(clientId, pageable); // 👈 corrigé
    }

    @Override
    public Reclamation getById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Reclamation not found: " + id));
    }

    @Override
    public Reclamation update(Long id, Reclamation reclamation) {
        Reclamation existing = getById(id);
        existing.setSujet(reclamation.getSujet());
        existing.setDescription(reclamation.getDescription());
        existing.setType(reclamation.getType());
        existing.setStatus(reclamation.getStatus());
        return repo.save(existing);
    }

    @Override
    public Reclamation traiter(Long id, String adminResponse, ReclamationStatus status) {
        Reclamation existing = getById(id);

        if (existing.getStatus() == ReclamationStatus.RESOLUE ||
                existing.getStatus() == ReclamationStatus.REJETEE) {
            throw new RuntimeException("Reclamation already processed");
        }

        existing.setAdminResponse(adminResponse);
        existing.setStatus(status);
        return repo.save(existing);
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }
}