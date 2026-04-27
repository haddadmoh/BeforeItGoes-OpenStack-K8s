package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Association;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.AssociationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AssociationServiceImpl implements AssociationService {

    private final AssociationRepository repo;

    @Override
    public List<Association> getAll() {
        return repo.findAll();
    }

    @Override
    public List<Association> getActive() {
        return repo.findByIsActiveTrue();
    }

    @Override
    public Association getById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Association not found: " + id));
    }

    @Override
    public Association create(Association association) {
        if (repo.existsByNameIgnoreCase(association.getName())) {
            throw new RuntimeException("DUPLICATE_NAME");
        }
        return repo.save(association);
    }

    @Override
    public Association update(Long id, Association association) {
        Association existing = getById(id);
        existing.setName(association.getName());
        existing.setDescription(association.getDescription());
        existing.setEmail(association.getEmail());
        existing.setPhone(association.getPhone());
        existing.setAddress(association.getAddress());
        existing.setDomain(association.getDomain());
        return repo.save(existing);
    }

    @Override
    public void toggleActive(Long id) {
        Association existing = getById(id);
        existing.setActive(!existing.isActive());
        repo.save(existing);
        log.info("Association #{} toggled to active={}", id, existing.isActive());
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }
}