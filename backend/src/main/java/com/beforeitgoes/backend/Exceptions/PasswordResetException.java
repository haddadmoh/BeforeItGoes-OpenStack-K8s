package com.beforeitgoes.backend.Exceptions;

import org.springframework.http.HttpStatus;

public class PasswordResetException extends RuntimeException {

    private final HttpStatus status;
    private final String result;

    public PasswordResetException(HttpStatus status, String result, String message) {
        super(message);
        this.status = status;
        this.result = result;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getResult() {
        return result;
    }
}
