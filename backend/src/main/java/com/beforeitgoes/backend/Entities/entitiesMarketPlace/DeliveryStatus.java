package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

public enum DeliveryStatus {

    /** Created, not yet accepted by a driver */
    PENDING,

    /** Driver acknowledged and accepted the delivery */
    ACCEPTED,

    /** Driver assigned and heading to vendor */
    ASSIGNED,

    /** Driver is en route to the vendor */
    ON_THE_WAY_TO_VENDOR,

    /** Driver has reached the vendor location */
    ARRIVED_AT_VENDOR,

    /** Driver has picked up the order from vendor */
    PICKED_UP,

    /** Driver on the way to client */
    ON_THE_WAY,

    /** Driver is en route to the client after pickup */
    ON_THE_WAY_TO_CLIENT,

    /** Driver arrived at client location */
    ARRIVED,

    /** Order successfully delivered */
    DELIVERED,

    /** Delivery failed — see failedReason */
    FAILED,

    /** Cancelled before pickup */
    CANCELLED
}
