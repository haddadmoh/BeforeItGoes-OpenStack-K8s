package com.beforeitgoes.backend.Entities.entitiesMarketPlace;

public enum DeliveryManStatus {

    /** Driver is not connected — no assignments allowed */
    OFFLINE,

    /** Driver is connected and ready to accept deliveries */
    AVAILABLE,

    /** Driver is currently handling one or more deliveries */
    ON_DELIVERY,

    /** Driver is temporarily paused (break, fuel, etc.) */
    PAUSED
}
