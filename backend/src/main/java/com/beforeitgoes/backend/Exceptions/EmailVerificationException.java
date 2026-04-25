package com.beforeitgoes.backend.Exceptions;

import org.springframework.http.HttpStatus;

public class EmailVerificationException extends RuntimeException {

    private final HttpStatus status;
    private final String result;

    public EmailVerificationException(HttpStatus status, String result, String message) {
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
