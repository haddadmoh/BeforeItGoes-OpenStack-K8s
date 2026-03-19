package com.beforeitgoes.backend.Exceptions;

public class InvalidCaptchaException extends RuntimeException {

    public InvalidCaptchaException(String message) {
        super(message);
    }
}
