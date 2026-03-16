package com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
