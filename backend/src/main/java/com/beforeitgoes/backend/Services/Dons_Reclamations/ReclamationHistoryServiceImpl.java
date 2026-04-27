package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Repositories.Dons_Reclamations.ReclamationHistoryRepository;
import com.beforeitgoes.backend.dto.dtoDonations.ReclamationHistoryDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReclamationHistoryServiceImpl implements ReclamationHistoryService {

    private final ReclamationHistoryRepository repo;

    @Override
    public List<ReclamationHistoryDto> getHistory(Long reclamationId) {
        return repo.findByReclamation_IdOrderByChangedAtAsc(reclamationId)
                .stream()
                .map(h -> ReclamationHistoryDto.builder()
                        .id(h.getId())
                        .oldStatus(h.getOldStatus())
                        .newStatus(h.getNewStatus())
                        .changedBy(h.getChangedBy())
                        .changedAt(h.getChangedAt())
                        .note(h.getNote())
                        .build())
                .collect(Collectors.toList());
    }
}