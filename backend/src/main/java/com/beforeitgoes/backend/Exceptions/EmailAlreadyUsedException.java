package com.beforeitgoes.backend.Exceptions;

public class EmailAlreadyUsedException extends RuntimeException {

    public EmailAlreadyUsedException(String email) {
        super("The email address \"" + email + "\" is already used by another account.");
    }
}
