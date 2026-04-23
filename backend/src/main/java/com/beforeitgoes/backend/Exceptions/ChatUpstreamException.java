package com.beforeitgoes.backend.Exceptions;

import org.springframework.http.HttpStatus;

public class ChatUpstreamException extends RuntimeException {

    private final HttpStatus status;
    private final String upstreamBody;

    public ChatUpstreamException(HttpStatus status, String message) {
        this(status, message, null);
    }

    public ChatUpstreamException(HttpStatus status, String message, String upstreamBody) {
        super(message);
        this.status = status;
        this.upstreamBody = upstreamBody;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getUpstreamBody() {
        return upstreamBody;
    }

    public boolean isRateLimited() {
        return status == HttpStatus.TOO_MANY_REQUESTS;
    }

    public boolean isRetryable() {
        return status.is5xxServerError();
    }
}
