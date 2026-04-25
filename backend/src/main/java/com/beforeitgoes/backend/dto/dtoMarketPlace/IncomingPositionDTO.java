package com.beforeitgoes.backend.dto.dtoMarketPlace;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Payload reçu du livreur via STOMP sur /app/position/{livreurId}.
 * Volontairement minimal : le livreur n'envoie que ses coordonnées.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class IncomingPositionDTO {
    private Double latitude;
    private Double longitude;
}
