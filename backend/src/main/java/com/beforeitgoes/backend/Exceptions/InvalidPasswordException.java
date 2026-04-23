package com.beforeitgoes.backend.Exceptions;

public class InvalidPasswordException extends RuntimeException {

    public InvalidPasswordException() {
        super("The current password is incorrect");
    }
}
