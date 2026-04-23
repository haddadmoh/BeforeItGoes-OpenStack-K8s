package com.beforeitgoes.backend.Exceptions;

public class ExternalAuthenticationException extends RuntimeException {

    public ExternalAuthenticationException(String message) {
        super(message);
    }
}
