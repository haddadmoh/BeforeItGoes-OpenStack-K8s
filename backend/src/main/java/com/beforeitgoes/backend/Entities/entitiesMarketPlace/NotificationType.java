package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

public enum NotificationType {
    RESERVATION_CREATED,     // → VENDOR
    RESERVATION_CONFIRMED,   // → CLIENT
    RESERVATION_CANCELLED,   // → CLIENT
    RESERVATION_COLLECTED,   // → CLIENT
    DELIVERY_ASSIGNED,       // → CLIENT
    DELIVERY_PICKED_UP,      // → CLIENT
    DELIVERY_ON_THE_WAY,     // → CLIENT
    DELIVERY_ARRIVED,        // → CLIENT
    DELIVERY_DELIVERED,      // → CLIENT
    DELIVERY_FAILED,         // → CLIENT
    DELIVERY_REASSIGNED,     // → CLIENT
    DELIVERY_RATED,          // → VENDOR (driver rated)
    DELIVERY_DELAYED,        // → CLIENT + VENDOR (SLA breached)
    DRIVER_TIMEOUT           // → CLIENT (driver didn't accept — reassigning)
}
