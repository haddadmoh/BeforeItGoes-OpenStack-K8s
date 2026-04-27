package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.dto.dtoDonations.ReclamationHistoryDto;
import java.util.List;

public interface ReclamationHistoryService {
    List<ReclamationHistoryDto> getHistory(Long reclamationId);
}