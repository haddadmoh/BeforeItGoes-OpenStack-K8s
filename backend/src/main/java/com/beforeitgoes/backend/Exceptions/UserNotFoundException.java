package com.beforeitgoes.backend.Exceptions;

public class UserNotFoundException extends RuntimeException {

    public UserNotFoundException(Long userId) {
        super("User with id " + userId + " was not found");
    }

    public UserNotFoundException(String message) {
        super(message);
    }
}
