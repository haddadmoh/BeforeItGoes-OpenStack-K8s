package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

public enum ReservationStatus {
    PENDING,    // En attente de confirmation
    CONFIRMED,  // Confirmée par le vendor
    CANCELLED,  // Annulée (par client ou vendor)
    COLLECTED,  // Récupérée par le client
    EXPIRED     // Non récupérée dans le créneau pickup
}