package com.beforeitgoes.backend.Exceptions;

public class PhoneAlreadyUsedException extends RuntimeException {

    public PhoneAlreadyUsedException() {
        super("The phone number is already used by another account.");
    }
}
