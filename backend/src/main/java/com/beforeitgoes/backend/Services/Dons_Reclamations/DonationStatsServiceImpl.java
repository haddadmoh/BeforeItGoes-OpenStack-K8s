package com.beforeitgoes.backend.Services.Dons_Reclamations;

import com.beforeitgoes.backend.Repositories.Dons_Reclamations.DonationRepository;
import com.beforeitgoes.backend.dto.dtoReclamations.DonationStatsDto;
import com.beforeitgoes.backend.dto.dtoReclamations.MonthlyStatDto;
import com.beforeitgoes.backend.dto.dtoReclamations.TopAssociationDto;
import com.beforeitgoes.backend.dto.dtoReclamations.TopVendorDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DonationStatsServiceImpl implements DonationStatsService {

    private final DonationRepository repo;

    @Override
    public DonationStatsDto getStats() {

        // ✅ Total
        Long total = repo.countTotal();

        // ✅ Par status
        Map<String, Long> byStatus = new HashMap<>();
        repo.countByStatus().forEach(row ->
                byStatus.put(row[0].toString(), (Long) row[1])
        );

        // ✅ Top vendors
        List<TopVendorDto> topVendors = repo.topVendors().stream()
                .limit(5)
                .map(row -> TopVendorDto.builder()
                        .fullName((String) row[0])
                        .email((String) row[1])
                        .count((Long) row[2])
                        .build())
                .collect(Collectors.toList());

        // ✅ Evolution mensuelle
        List<MonthlyStatDto> monthly = repo.monthlyEvolution().stream()
                .map(row -> MonthlyStatDto.builder()
                        .year(((Number) row[0]).intValue())
                        .month(((Number) row[1]).intValue())
                        .count((Long) row[2])
                        .build())
                .collect(Collectors.toList());

        // ✅ Top associations
        List<TopAssociationDto> topAssociations = repo.topAssociations().stream()
                .limit(5)
                .map(row -> TopAssociationDto.builder()
                        .name((String) row[0])
                        .domain(row[1] != null ? (String) row[1] : "—")
                        .count((Long) row[2])
                        .build())
                .collect(Collectors.toList());

        return DonationStatsDto.builder()
                .total(total)
                .byStatus(byStatus)
                .topVendors(topVendors)
                .monthlyEvolution(monthly)
                .topAssociations(topAssociations) // ✅
                .build();
    }
}