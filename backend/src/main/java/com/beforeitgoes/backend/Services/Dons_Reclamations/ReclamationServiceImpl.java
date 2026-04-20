package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Entities.Dons_Reclamations.Reclamation;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationHistory;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationPriority;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationStatus;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Entities.entitiesMarketPlace.Offer;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationHistoryRepository;
import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationRepository;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Repositories.repositoriesMarketPlace.OfferRepository;
import com.beforeitgoes.backend.Services.Dons_Reclamations.Notifications.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationType;
import com.beforeitgoes.backend.Entities.Dons_Reclamations.ReclamationPriority;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReclamationServiceImpl implements ReclamationService {

    private final ReclamationRepository repo;
    private final UserRepository userRepository;
    private final OfferRepository offerRepository;
    @Qualifier("donsReclamationsNotificationService")
    private final NotificationService notificationService;
    private final ReclamationHistoryRepository historyRepo;
    private final ModerationService moderationService;
    private final ReclamationRepository reclamationRepository;

    @Override
    public Reclamation create(Reclamation reclamation, Long clientId, Long offerId) {

        // ✅ Anti-spam
        LocalDateTime startOfDay = LocalDateTime.now().toLocalDate().atStartOfDay();
        Long todayCount = repo.countTodayByClient(clientId, startOfDay);
        if (todayCount >= 3) {
            throw new RuntimeException("SPAM_LIMIT");
        }

        // ✅ Modération
        moderationService.checkContent(reclamation.getSujet(), reclamation.getDescription());

        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("User not found: " + clientId));

        if (client.getRole() != Role.CLIENT) {
            throw new RuntimeException("User is not a CLIENT");
        }

        Offer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new RuntimeException("Offer not found: " + offerId));

        reclamation.setClient(client);
        reclamation.setOffer(offer);
        Reclamation saved = repo.save(reclamation);

        // ✅ Escalade automatique si priorité HAUTE
        if (saved.getPriority() == ReclamationPriority.HAUTE) {
            String clientName = saved.isAnonymous()
                    ? "Anonymous"
                    : saved.getClient().getFullName();
            notificationService.notifyEscalade(
                    saved.getId(),
                    saved.getSujet(),
                    clientName
            );
            log.warn("🚨 Auto-escalade triggered for reclamation #{}", saved.getId());
        }

        return saved;
    }

    @Override
    public Page<Reclamation> search(Long clientId, String search, String status, Pageable pageable) {
        ReclamationStatus reclamationStatus = null;
        if (status != null && !status.isBlank()) {
            try {
                reclamationStatus = ReclamationStatus.valueOf(status);
            } catch (IllegalArgumentException e) {
                // status invalide — ignore
            }
        }
        return repo.searchReclamations(clientId, search, reclamationStatus, pageable);
    }

    @Override
    public Page<Reclamation> getAllByClientId(Long clientId, Pageable pageable) {
        return repo.findByClient_Id(clientId, pageable);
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

        // ✅ Sauvegarde l'historique
        ReclamationHistory history = ReclamationHistory.builder()
                .reclamation(existing)
                .oldStatus(existing.getStatus())
                .newStatus(status)
                .changedBy("ADMIN")
                .note(adminResponse)
                .build();
        historyRepo.save(history);

        existing.setAdminResponse(adminResponse);
        existing.setStatus(status);
        Reclamation saved = repo.save(existing);

        String clientEmail = existing.getClient().getEmail();
        notificationService.notifyReclamationStatus(clientEmail, saved.getId(), status.name());

        if (adminResponse != null && !adminResponse.isBlank()) {
            notificationService.notifyReclamationResponse(clientEmail, saved.getId(), adminResponse);
        }

        return saved;
    }

    @Override
    public Page<Reclamation> searchByVendor(
            Long vendorId,
            String search,
            ReclamationStatus status,
            ReclamationType type,
            ReclamationPriority priority,
            LocalDateTime fromDate,
            LocalDateTime toDate,
            Pageable pageable
    ) {
        var spec = ReclamationSpecifications.withFiltersForVendor(
                vendorId, search, status, type, priority, fromDate, toDate
        );
        return reclamationRepository.findAll(spec, pageable);
    }

    @Override
    public Page<Reclamation> getByVendorOffers(Long vendorId, Pageable pageable) {
        return repo.findByOffer_Vendor_Id(vendorId, pageable);
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }
}