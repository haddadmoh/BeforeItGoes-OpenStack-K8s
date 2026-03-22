package com.beforeitgoes.backend.Services.Dons_Reclamations;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
@Service
@RequiredArgsConstructor
public class ReclamationServiceImpl implements ReclamationService {

    private final ReclamationRepository repo;
    private final UserRepository userRepository;

    @Override
    public Reclamation create(Reclamation reclamation, Long clientId) {
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("User not found: " + clientId));

        // Vérifie que c'est bien un CLIENT
        if (client.getRole() != Role.CLIENT) {
            throw new RuntimeException("User is not a CLIENT");
        }

        reclamation.setClient(client);
        return repo.save(reclamation);
    }

    @Override
    public List<Reclamation> getAll() {
        return repo.findAll();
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
    public void delete(Long id) {
        repo.deleteById(id);
    }
}