package com.beforeitgoes.backend.Exceptions;

public class InvalidCredentialsException extends RuntimeException {

    private final Integer remainingAttempts;

    public InvalidCredentialsException(String message, Integer remainingAttempts) {
        super(message);
        this.remainingAttempts = remainingAttempts;
    }

    public Integer getRemainingAttempts() {
        return remainingAttempts;
    }
}
