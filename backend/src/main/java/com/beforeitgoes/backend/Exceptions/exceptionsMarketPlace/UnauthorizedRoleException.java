package com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace;

public class UnauthorizedRoleException extends RuntimeException {

    public UnauthorizedRoleException(String message) {
        super(message);
    }
}
