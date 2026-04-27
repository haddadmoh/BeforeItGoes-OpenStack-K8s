package com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace;

public class ReservationNotFoundException extends ResourceNotFoundException {

    public ReservationNotFoundException(Long id) {
        super("Reservation not found with id: " + id);
    }
}