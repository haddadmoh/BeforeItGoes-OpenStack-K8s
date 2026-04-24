package com.beforeitgoes.backend.Entities.recyclage;

import com.beforeitgoes.backend.Entities.User;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "waste_lots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WasteLot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WasteType wasteType;

    @Column(nullable = false)
    private Double quantity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WasteLotStatus status;

    @Column(length = 500)
    private String description;

    @Column(length = 255)
    private String imageUrl;

    @Column(length = 255)
    private String rejectionReason;

    private LocalDateTime expiryDate;

    private Double processedQuantity;

    private Double compostProduced;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User vendor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recycle_partner_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User recyclePartner;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = WasteLotStatus.DECLARED;
        }
    }


    @Column(name = "collected_quantity")
    private Double collectedQuantity;

    @Column(name = "collection_notes", columnDefinition = "TEXT")
    private String collectionNotes;

    @Column(name = "collection_date")
    private LocalDateTime collectionDate;

    @Column(name = "contamination_rate")
    private Double contaminationRate;

    @Enumerated(EnumType.STRING)
    @Column(name = "moisture_level")
    private MoistureLevel moistureLevel;

    @Column(name = "sorting_notes", columnDefinition = "TEXT")
    private String sortingNotes;

    @Column(name = "estimated_processable_quantity")
    private Double estimatedProcessableQuantity;

    @Column(name = "estimated_output_quantity")
    private Double estimatedOutputQuantity;

    @Column(name = "estimated_rejected_quantity")
    private Double estimatedRejectedQuantity;

    @Column(name = "estimated_duration_days")
    private Integer estimatedDurationDays;

    @Column(name = "estimated_co2_saved_kg")
    private Double estimatedCo2SavedKg;

    @Enumerated(EnumType.STRING)
    @Column(name = "recommended_treatment")
    private TreatmentType recommendedTreatment;

    @Column(name = "recommendation_reason", columnDefinition = "TEXT")
    private String recommendationReason;

    @Column(name = "weather_adjusted_factor")
    private Double weatherAdjustedFactor;

    @Column(name = "average_temperature")
    private Double averageTemperature;

    @Column(name = "average_humidity")
    private Double averageHumidity;

    @Column(name = "precipitation_mm")
    private Double precipitationMm;

    @Enumerated(EnumType.STRING)
    @Column(name = "treatment_type")
    private TreatmentType treatmentType;

    @Column(name = "actual_output_quantity")
    private Double actualOutputQuantity;

    @Column(name = "treatment_started_at")
    private LocalDateTime treatmentStartedAt;

    @Column(name = "treatment_completed_at")
    private LocalDateTime treatmentCompletedAt;

    @Column(name = "processing_notes", columnDefinition = "TEXT")
    private String processingNotes;

    @Column(name = "delivery_destination")
    private String deliveryDestination;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;
}