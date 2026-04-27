package com.beforeitgoes.backend.dto.dtoReclamations;

import lombok.*;
import java.util.List;
import java.util.Map;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class DonationStatsDto {
    private Long total;
    private Map<String, Long> byStatus;
    private List<TopVendorDto> topVendors;
    private List<MonthlyStatDto> monthlyEvolution;
    private List<TopAssociationDto> topAssociations; // ✅

}