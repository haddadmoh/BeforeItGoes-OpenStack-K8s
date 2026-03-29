package com.beforeitgoes.backend.dto.recyclage;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class WasteLotReportDTO {
    private Long wasteLotId;
    private String wasteType;
    private Double inputQuantity;
    private Double outputQuantity;
    private Double compostProduced;
    private String processType;
    private String finalStatus;

    private String vendorName;
    private String vendorEmail;

    private String partnerName;
    private String partnerEmail;

    private LocalDateTime declaredAt;
    private LocalDateTime processedAt;
    private LocalDateTime deliveredAt;
}